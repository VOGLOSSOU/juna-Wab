const test = require('node:test')
const assert = require('node:assert/strict')
const compile = require('./helpers/compile.cjs')
const {createFakeReact, createJsxRuntime} = require('./helpers/fake-react.cjs')
const jsx = createJsxRuntime()
const flush = () => new Promise(resolve => setImmediate(resolve))
function find(node, predicate) {
  if (!node || typeof node !== 'object') return null
  if (Array.isArray(node)) { for (const child of node) { const found = find(child, predicate); if (found) return found } return null }
  if (predicate(node)) return node
  return find(node.props?.children, predicate)
}
const text = n => n == null || typeof n === 'boolean' ? '' : Array.isArray(n) ? n.map(text).join('') : typeof n === 'object' ? text(n.props?.children) : String(n)
const Prompt = compile('components/auth/account-sign-in-prompt.tsx', {'react/jsx-runtime':jsx, 'next/link':{__esModule:true,default:'a'}}).AccountSignInPrompt
function mount(t, file, {signed = false, api = {}} = {}) {
  const fake = createFakeReact(), calls = [], options = []
  let state = {user: signed ? {id:'A',role:'USER'} : undefined, isAuthenticated:signed}
  const auth = selector => typeof selector === 'function' ? selector(state) : state
  for (const key of ['window','document']) {
    const previous = global[key]
    global[key] = {visibilityState:'visible', addEventListener(){},removeEventListener(){}}
    t.after(() => { if (previous === undefined) delete global[key]; else global[key] = previous })
  }
  const record = name => async () => {calls.push(name); return []}
  const {default: Page} = compile(file, {
    react:fake.react,'react/jsx-runtime':jsx,
    'next/link':{__esModule:true,default:'a'},'next/image':{__esModule:true,default:'img'},
    'next/navigation':{useParams:()=>({id:'order-1',purchaseId:'pass-1'}),useRouter:()=>({push(){},replace(){}})},
    '@/lib/hooks/use-auth-guard':{useAuthGuard:(redirect, opts)=>{options.push(opts);return{hydrated:true,isAuthenticated:state.isAuthenticated}}},
    '@/lib/store/auth':{useAuthStore:auth},
    '@/components/auth/account-sign-in-prompt':{AccountSignInPrompt:Prompt},
    '@/lib/api/juna':{getMyJunaPurchases:record('passes'),getMyJunaOrders:record('junaOrders'),getJunaPurchase:record('pass'),getJunaOrder:record('junaOrder'),...api},
    '@/lib/api/bon-plan':{getMyBonPlanOrders:record('bonsPlans'),getBonPlanOrder:record('bonPlan'),getMyBonPlanTickets:record('bonTickets'),...api},
    '@/lib/api/orders':{getMyOrders:record('orders'),getOrder:record('order'),...api},
    '@/lib/api/tickets':{getMyTickets:record('tickets')},
    '@/lib/api/active-subscriptions':{getMyActiveSubscriptions:record('subscriptions'),...api},
    '@/components/cards/subscriber-card':{SubscriberCard:'SubscriberCard'},
    '@/components/bon-plans/order-lines':{BonPlanOrderLines:'OrderLines'},
    '@/components/ui/subscription-instructions':{SubscriptionInstructions:'Instructions'},
    '@/components/ui/status-badge':{StatusBadge:'StatusBadge'},'@/components/ui/button':{Button:'button'},
    '@/lib/utils/request-guard':compile('lib/utils/request-guard.ts'),
    '@/lib/utils/juna-claims':compile('lib/utils/juna-claims.ts'),
    '@/lib/utils/bon-plan-claims':compile('lib/utils/bon-plan-claims.ts'),
    '@/lib/utils/payment':{hasUnresolvedPayment:()=>false,paymentStatusLabel:()=>''},
    '@/lib/utils/api-error':{showApiError(){},isNotFoundError:()=>false,getApiErrorMessage:()=>''},
    '@/lib/utils':{formatPrice:String,formatDate:()=>'',getInitials:()=>'',ORDER_STATUS_COLORS:{},JUNA_ORDER_STATUS_LABELS:{},TICKET_STATUS_LABELS:{},TICKET_CATEGORY_LABELS:{}},
    'react-hot-toast':{__esModule:true,default:{success(){},error(){}}},
  })
  return {render:()=>fake.render(Page), calls, options, login(id='A'){state={user:{id,role:'USER'},isAuthenticated:true}},logout(){state={user:undefined,isAuthenticated:false}}}
}
const pages = [
 ['app/(main)/profile/juna/page.tsx','/profile/juna'],
 ['app/(main)/profile/bons-plans/page.tsx','/profile/bons-plans'],
 ['app/(main)/profile/subscriptions/page.tsx','/profile/subscriptions'],
 ['app/(main)/profile/orders/page.tsx','/profile/orders'],
 ['app/(main)/profile/juna/[purchaseId]/page.tsx','/profile/juna/pass-1'],
 ['app/(main)/profile/juna/orders/[id]/page.tsx','/profile/juna/orders/order-1'],
 ['app/(main)/profile/bons-plans/[id]/page.tsx','/profile/bons-plans/order-1'],
 ['app/(main)/profile/orders/[id]/page.tsx','/profile/orders/order-1'],
]
for (const [file,path] of pages) test(`guest invitation and return link: ${path}`,async t=>{
 const h=mount(t,file);const tree=h.render();await flush()
 assert.equal(tree.type,Prompt)
 assert.deepEqual(h.calls,[])
 assert.deepEqual(h.options[0],{redirect:false})
 const rendered=Prompt(tree.props),link=find(rendered,n=>n.type==='a')
 assert.equal(link.props.href,`/auth/login?redirect=${encodeURIComponent(path)}`)
 assert.match(text(rendered),/Se connecter/)
})
for (const file of pages.slice(0,4).map(p=>p[0])) test(`private data loads after login and hides again after logout: ${file}`,async t=>{
 const h=mount(t,file);h.render();assert.equal(h.calls.length,0)
 h.login();h.render();await flush();h.render();assert.ok(h.calls.length>0)
 h.logout();assert.equal(h.render().type,Prompt)
})
test('Juna list ignores a response belonging to a previous account',async t=>{
 let finish
 const old=new Promise(resolve=>{finish=resolve});let count=0
 const h=mount(t,pages[0][0],{signed:true,api:{getMyJunaPurchases:()=>++count===1?old:Promise.resolve([])}})
 h.render();h.login('B');h.render();await flush();h.render()
 finish([{id:'private-pass-A',offerNameSnapshot:'Secret du compte A',mealsRemaining:1,expiresAt:'2099-01-01'}]);await flush()
 assert.doesNotMatch(text(h.render()),/Secret du compte A/)
})
test('auth guard can show guests without weakening its existing redirect default',t=>{
 const prev=global.window;global.window={location:{pathname:'/profile/juna',search:''}};t.after(()=>{if(prev===undefined)delete global.window;else global.window=prev})
 for(const redirect of [true,false]){
  const fake=createFakeReact(),calls=[]
  const {useAuthGuard}=compile('lib/hooks/use-auth-guard.ts',{react:fake.react,'next/navigation':{useRouter:()=>({replace:url=>calls.push(url)})},'@/lib/store/auth':{useAuthStore:()=>({isAuthenticated:false})}})
  const run=()=>useAuthGuard(undefined,{redirect});fake.render(run);fake.render(run)
  assert.equal(calls.length,redirect?1:0)
 }
})
test('discovery cards keep mobile wording, colors, illustrations and CTA destinations',()=>{
 const mod=compile('components/cards/discovery-carousel.tsx',{'react/jsx-runtime':jsx,'next/link':{__esModule:true,default:'a'},'next/image':{__esModule:true,default:'img'}})
 assert.deepEqual(mod.DISCOVERY_CARDS[0].details,['Un seul paiement','Plusieurs restaurants'])
 assert.deepEqual(mod.DISCOVERY_CARDS[1].details,['Une commande, sans engagement','Avec ou sans suppléments'])
 const pass=mod.DiscoveryCard({index:0,active:true}),bon=mod.DiscoveryCard({index:1,active:true})
 assert.match(text(pass),/Un pass, plusieurs restos, les plats que vous voulez\./)
 assert.match(text(bon),/Votre prochain bon plan\./)
 assert.match(pass.props.style.background,/#2E7D40.*#1A5C2A.*#0F3D1A/)
 assert.match(bon.props.style.background,/#A52D0D.*#E44516.*#F4521E/)
 assert.equal(find(pass,n=>n.type==='a').props.href,'/juna')
 assert.equal(find(bon,n=>n.type==='a').props.href,'/bons-plans')
 assert.equal(find(bon,n=>n.type==='img').props.src,'/images/discovery/onboarding-attieke-poulet.webp')
})
