const {test} = require('node:test')
const assert = require('node:assert/strict')
const compile = require('./helpers/compile.cjs')
const {createFakeReact, createJsxRuntime, findClickable} = require('./helpers/fake-react.cjs')
const flush = async () => { for (let i = 0; i < 30; i++) await Promise.resolve() }
const text = node => node == null ? '' : Array.isArray(node) ? node.map(text).join('') : typeof node === 'object' ? text(node.props?.children) : String(node)
function find(node, predicate) {
  if (!node || typeof node !== 'object') return null
  if (Array.isArray(node)) return node.map(n => find(n, predicate)).find(Boolean) ?? null
  return predicate(node) ? node : find(node.props?.children, predicate)
}
const payload = {providerId:'resto',lines:[{role:'MAIN',mealId:'meal-1',quantity:1}],deliveryMethod:'PICKUP',clientRequestId:'request-A',phoneNumber:'2290166000000',provider:'MTN',expectedTotalAmount:3000}
const pending = {checkoutId:'checkout-A',paymentId:'payment-A',status:'PROCESSING',orderId:null,message:'En cours'}

function harness(t, api = {}) {
  const oldWindow = global.window, oldSet = global.setTimeout, oldClear = global.clearTimeout
  const items = new Map(), timers = new Map()
  let denied = false, nextTimer = 0
  global.window = {sessionStorage:{getItem:key=>items.get(key)??null,setItem:(key,v)=>{if(denied)throw new Error('Storage denied');items.set(key,String(v))},removeItem:key=>items.delete(key)}}
  global.setTimeout = fn => { const id = ++nextTimer; timers.set(id, fn); return id }
  global.clearTimeout = id => timers.delete(id)
  t.after(()=>{if(oldWindow===undefined)delete global.window;else global.window=oldWindow;global.setTimeout=oldSet;global.clearTimeout=oldClear})
  const session = compile('lib/utils/session-intent.ts')
  const storage = compile('lib/utils/bon-plan-session.ts',{'./session-intent':session})
  const errors = compile('lib/utils/api-error.ts',{'react-hot-toast':{__esModule:true,default:{error(){}}}})
  const state={user:{id:'A'},isAuthenticated:true,authRevision:1}
  const auth=selector=>selector(state);auth.getState=()=>state
  const react=createFakeReact(), calls=[], routes=[]
  const module=compile('app/(main)/bons-plans/checkout/_bons-plans-checkout-client.tsx',{
    react:react.react,'react/jsx-runtime':createJsxRuntime(),'next/navigation':{useRouter:()=>({replace:path=>routes.push(path),push:path=>routes.push(path)}),useSearchParams:()=>({get:()=> 'meal-1'})},
    'next/link':{__esModule:true,default:'a'},'@/lib/hooks/use-auth-guard':{useAuthGuard:()=>({isAuthenticated:state.isAuthenticated,hydrated:true})},'@/lib/store/auth':{useAuthStore:auth},
    '@/lib/api/bon-plan':{createBonPlanCheckout:async p=>{calls.push(p);return api.create ? api.create(p):pending},getBonPlanCheckoutStatus:api.status??(async()=>pending)},
    '@/lib/utils/payment':{MOBILE_MONEY_OPERATORS:[{provider:'MTN',label:'MTN'}],normalizePaymentPhone:p=>p},
    '@/lib/utils/request-id':{generateRequestId:()=>`request-${state.user.id}`},'@/lib/utils/bon-plan-session':storage,'@/lib/utils/api-error':errors,
    '@/components/ui/button':{Button:'Button'},'@/components/ui/input':{Input:'Input'},'@/lib/utils':{formatPrice:String},
  })
  const render=()=>react.render(module.BonPlanCheckoutForm)
  const seed=(account='A')=>storage.writeBonPlanQuote('meal-1',account,{providerId:'resto',lines:payload.lines,deliveryMethod:'PICKUP'},{totalAmount:3000,lines:[{role:'MAIN',mealNameSnapshot:'Poulet'}]})
  const intent=(account='A')=>({ownerId:account,clientRequestId:payload.clientRequestId,payload,submitted:true})
  function form(){render();return render()}
  function pay(){let tree=render();findClickable(tree,'MTN').props.onClick();tree=render();find(tree,n=>n.props?.placeholder==='0166000000').props.onChange({target:{value:'0166000000'}});tree=render();return findClickable(tree,'Payer 3000').props.onClick()}
  return {items,storage,state,render,seed,intent,form,pay,calls,routes,timers,deny:()=>{denied=true}}
}

test('checkout: a failed persistence prevents any payment initiation',async t=>{
  const h=harness(t);h.seed();h.form();h.deny();await h.pay()
  assert.equal(h.calls.length,0);assert.match(text(h.render()),/Aucun paiement n’a été lancé/)
})

test('checkout: different accounts keep independent pending intents for the same meal',t=>{
  const h=harness(t)
  h.storage.writeBonPlanIntent('meal-1',h.intent('A'));h.storage.writeBonPlanIntent('meal-1',h.intent('B'))
  assert.equal(h.storage.readBonPlanIntent('meal-1','A').ownerId,'A')
  assert.equal(h.storage.readBonPlanIntent('meal-1','B').ownerId,'B')
  h.storage.clearBonPlanIntent('meal-1','B')
  assert.equal(h.storage.readBonPlanIntent('meal-1','A').ownerId,'A')
  assert.equal(h.storage.readBonPlanIntent('meal-1','B'),null)
})

test('checkout: a legacy pending intent is migrated only for its owner',t=>{
  const h=harness(t);h.items.set('bons-plans-checkout:meal-1',JSON.stringify(h.intent('A')))
  assert.equal(h.storage.readBonPlanIntent('meal-1','B'),null)
  assert.equal(h.storage.readBonPlanIntent('meal-1','A').payload.clientRequestId,'request-A')
  assert.ok(h.items.has('bons-plans-checkout:A:meal-1'))
})

test('checkout: 5xx, unknown codes and intent conflicts never release a submitted intent',async t=>{
  for(const [status,code] of [[503,'SERVER_ERROR'],[422,'NEW_CODE'],[409,'BON_PLAN_CHECKOUT_REQUEST_CONFLICT'],[409,'BON_PLAN_QUOTE_PRICE_CHANGED']]){
    await t.test(code,async t=>{
      const h=harness(t,{create:async()=>{throw {response:{status,data:{error:{code}}}}}})
      h.storage.writeBonPlanIntent('meal-1',h.intent());h.form();await flush()
      assert.ok(h.storage.readBonPlanIntent('meal-1','A'))
    })
  }
})

test('checkout: price change on the first submission leads to a fresh quote, not the old payment form',async t=>{
  const h=harness(t,{create:async()=>{throw {response:{status:409,data:{error:{code:'BON_PLAN_QUOTE_PRICE_CHANGED'}}}}}})
  h.seed();h.form();await h.pay()
  assert.equal(h.storage.readBonPlanIntent('meal-1','A'),null)
  assert.equal(h.storage.readBonPlanQuote('meal-1','A'),null)
  assert.match(text(h.render()),/Revoir mon devis/)
  assert.equal(findClickable(h.render(),'Réessayer'),null)
  assert.equal(find(h.render(),n=>n.props?.href==='/bons-plans/meal-1').props.href,'/bons-plans/meal-1')
})

test('checkout: a late result from account A cannot alter B or clear B intention',async t=>{
  let release
  const h=harness(t,{create:()=>new Promise(resolve=>{release=resolve})})
  h.seed();h.form();const payment=h.pay()
  assert.equal(h.calls.length,1)
  h.state.user={id:'B'};h.state.authRevision++;h.seed('B');h.form()
  const b={...h.intent('B'),payload:{...payload,clientRequestId:'request-B'},clientRequestId:'request-B'}
  h.storage.writeBonPlanIntent('meal-1',b)
  release({...pending,status:'SUCCESS',orderId:'order-A'});await payment;await flush()
  assert.deepEqual(h.routes,[])
  assert.ok(h.storage.readBonPlanIntent('meal-1','A'))
  assert.equal(h.storage.readBonPlanIntent('meal-1','B').clientRequestId,'request-B')
})

test('checkout: a recovered response-lost payment replays the exact immutable payload',async t=>{
  const h=harness(t);h.storage.writeBonPlanIntent('meal-1',h.intent());h.form();await flush()
  assert.equal(h.calls.length,1);assert.deepEqual(h.calls[0],payload)
  assert.equal(h.storage.readBonPlanIntent('meal-1','A').checkoutId,'checkout-A')
})

test('checkout: verification requests do not overlap, and account changes cancel scheduled checks',async t=>{
  const h=harness(t);h.seed();h.form();await h.pay()
  assert.equal(h.timers.size,1)
  h.state.user={id:'B'};h.state.authRevision++;h.seed('B');h.form()
  assert.equal(h.timers.size,0)
})

test('checkout: two clicks in the same render issue only one payment',async t=>{
  let release
  const h=harness(t,{create:()=>new Promise(resolve=>{release=resolve})})
  h.seed();h.form();let tree=h.render();findClickable(tree,'MTN').props.onClick();tree=h.render();find(tree,n=>n.props?.placeholder==='0166000000').props.onChange({target:{value:'0166000000'}})
  const button=findClickable(h.render(),'Payer 3000');const first=button.props.onClick();await button.props.onClick()
  assert.equal(h.calls.length,1);release(pending);await first
})
