const {test}=require('node:test')
const assert=require('node:assert/strict')
const compile=require('./helpers/compile.cjs')
const {createFakeReact,createJsxRuntime,findClickable}=require('./helpers/fake-react.cjs')
const flush=async()=>{for(let i=0;i<30;i++)await Promise.resolve()}
function find(node,predicate){if(!node||typeof node!=='object')return null;if(Array.isArray(node))return node.map(n=>find(n,predicate)).find(Boolean)??null;return predicate(node)?node:find(node.props?.children,predicate)}
const text=n=>n==null?'':Array.isArray(n)?n.map(text).join(''):typeof n==='object'?text(n.props?.children):String(n)
const lines=[{id:'line-1',role:'MAIN',mealNameSnapshot:'Poulet',pricingLabelSnapshot:'Demi',quantity:1,unitPrice:2000,includedItemsSnapshot:[{label:'Riz'}]}]
const order={id:'order-1',status:'PAID',orderNumber:'BP-1',lines,user:{name:'Client',phone:'0166000000'},provider:{businessName:'Resto'},totalAmount:2000,netAmount:1900,commissionAmount:100,deliveryMethod:'PICKUP'}
function mount(t,{file='app/(main)/dashboard/bon-plan-orders/[id]/page.tsx',api={},isProvider=true}={}){
 const prev=global.document;global.document={addEventListener(){},removeEventListener(){}};t.after(()=>{if(prev===undefined)delete global.document;else global.document=prev})
 const fake=createFakeReact(), jsx=createJsxRuntime(), router={replace(){},push(){}}
 const errors=compile('lib/utils/api-error.ts',{'react-hot-toast':{__esModule:true,default:{error(){}}}})
 const auth=selector=>typeof selector==='function'?selector({user:{id:'A'},isProvider}):{user:{id:'A'},isProvider}
 const component=compile(file,{react:fake.react,'react/jsx-runtime':jsx,'next/navigation':{useParams:()=>({id:'order-1'}),useSearchParams:()=>({get:()=> 'order-1'}),useRouter:()=>router},'next/link':{__esModule:true,default:'a'},
  '@/components/auth/account-sign-in-prompt': {AccountSignInPrompt: 'AccountSignInPrompt'},
    '@/lib/hooks/use-auth-guard':{useAuthGuard:()=>({isAuthenticated:true,hydrated:true})},'@/lib/store/auth':{useAuthStore:auth},
  '@/lib/api/bon-plan':{getBonPlanOrder:async()=>order,getMyBonPlanTickets:async()=>({items:[]}),acceptBonPlanOrder:async()=>({id:'order-1',status:'ACCEPTED'}),...api},
  '@/components/ui/button':{Button:'Button'},'@/components/ui/badge':{Badge:'Badge'},'@/components/bon-plans/order-lines':{BonPlanOrderLines:'OrderLines'},'@/lib/utils/api-error':errors,'@/lib/utils/request-guard':compile('lib/utils/request-guard.ts'),
  '@/lib/utils/bon-plan-claims':compile('lib/utils/bon-plan-claims.ts'),
  '@/lib/utils':{formatPrice:String,formatDate:()=>'',BON_PLAN_PROVIDER_ORDER_STATUS_LABELS:{PAID:'Payée',ACCEPTED:'En préparation'},BON_PLAN_ORDER_STATUS_LABELS:{ACCEPTED:'En préparation'},BON_PLAN_ORDER_STATUS_COLORS:{},TICKET_CATEGORY_LABELS:{},TICKET_STATUS_LABELS:{}},
  'react-hot-toast':{__esModule:true,default:{success(){},error(){}}},
 })
 const Component=file.includes('checkout/confirmation')?component.default().props.children.type:component.default
 const render=()=>fake.render(Component)
 return{render}
}

test('provider action preserves the lines and client loaded before a scalar response',async t=>{
 const h=mount(t);h.render();await flush();await findClickable(h.render(),'Accepter la commande').props.onClick()
 const tree=h.render();assert.deepEqual(find(tree,n=>n.type==='OrderLines').props.lines,lines)
 assert.match(text(tree),/Appeler le client/)
})

test('provider order: network error offers retry, only 404 means missing',async t=>{
 const h=mount(t,{api:{getBonPlanOrder:async()=>{throw{response:{status:503}}}}});h.render();await flush()
 assert.ok(findClickable(h.render(),'Réessayer'));assert.doesNotMatch(text(h.render()),/introuvable/)
})

test('client cannot confirm while a claim is active or claims failed to load',async t=>{
 for(const failed of [false,true])await t.test(failed?'read failure':'active claim',async t=>{
  const h=mount(t,{file:'app/(main)/profile/bons-plans/[id]/page.tsx',isProvider:false,api:{getBonPlanOrder:async()=>({...order,status:'ACCEPTED'}),getMyBonPlanTickets:async()=>{if(failed)throw Error('network');return{items:[{id:'ticket-1',status:'OPEN',subject:'Non reçu'}]}}}})
  h.render();await flush();const tree=h.render()
  assert.equal(findClickable(tree,"J'ai reçu ma commande"),null)
  if(failed)assert.ok(findClickable(tree,'Réessayer les réclamations'))
 })
})

test('client confirmation preserves already-loaded line snapshots',async t=>{
 const h=mount(t,{file:'app/(main)/profile/bons-plans/[id]/page.tsx',isProvider:false,api:{getBonPlanOrder:async()=>({...order,status:'ACCEPTED'}),confirmBonPlanOrderReceived:async()=>({id:'order-1',status:'COMPLETED'})}})
 h.render();await flush();await findClickable(h.render(),"J'ai reçu ma commande").props.onClick()
 assert.deepEqual(find(h.render(),n=>n.type==='OrderLines').props.lines,lines)
})

test('ordered variant and included content are rendered from snapshots, without a live Meal',()=>{
 const {BonPlanOrderLines}=compile('components/bon-plans/order-lines.tsx',{'react/jsx-runtime':createJsxRuntime(),'@/lib/utils':{formatPrice:String}})
 const rendered=text(BonPlanOrderLines({lines}));assert.match(rendered,/Option : Demi/);assert.match(rendered,/Inclus : Riz/)
})


test('confirmation and payout detail distinguish a transient failure from a missing resource',async t=>{
 for(const file of ['app/(main)/bons-plans/checkout/confirmation/page.tsx','app/(main)/dashboard/payouts/bon-plans/[id]/page.tsx'])await t.test(file,async t=>{
  const unavailable = async () => Promise.reject({response:{status:503}})
  const h=mount(t,{file,api:{getBonPlanOrder:unavailable,getMyBonPlanPayoutLot:unavailable}})
  h.render();await flush();assert.ok(findClickable(h.render(),'Réessayer'));assert.doesNotMatch(text(h.render()),/introuvable/)
 })
})

test('meal form omits an unclassified category on create, but sends null to clear an existing category',async()=>{
 const fake=createFakeReact(),calls=[]
 const existing={id:'meal-1',name:'Poulet',description:'Un plat complet',price:3000,priceType:'FIXED',imageUrl:'https://example.invalid/plat.jpg',mealType:'LUNCH',category:'MAIN_COURSE',isActive:true}
 const {default:Page}=compile('app/(main)/dashboard/meals/page.tsx',{
  react:fake.react,'react/jsx-runtime':createJsxRuntime(),'next/image':{__esModule:true,default:'img'},
  '@/components/auth/account-sign-in-prompt': {AccountSignInPrompt: 'AccountSignInPrompt'},
    '@/lib/hooks/use-auth-guard':{useAuthGuard:()=>({isAuthenticated:true,hydrated:true})},
  '@/lib/api/meals':{getMyMeals:async()=>[existing],createMeal:async p=>{calls.push({kind:'create',payload:p});return{...p,id:'new-meal'}},updateMeal:async(id,p)=>{calls.push({kind:'update',payload:p});return{...existing,...p}}},
  '@/lib/api/upload':{uploadImage:async()=> 'https://example.invalid/plat.jpg'},'@/components/ui/button':{Button:'Button'},'@/components/ui/input':{Input:'Input'},
  '@/lib/utils':{formatPrice:String},'@/lib/utils/api-error':{showApiError(){}},'react-hot-toast':{__esModule:true,default:{success(){}}},
 })
 const render=()=>fake.render(Page)
 render();await flush();findClickable(render(),'Ajouter un plat').props.onClick()
 find(render(),n=>n.props?.label==='Nom *').props.onChange({target:{value:'Nouveau plat'}})
 find(render(),n=>n.type==='textarea').props.onChange({target:{value:'Un plat complet'}})
 find(render(),n=>n.props?.label==='Prix (XOF) *').props.onChange({target:{value:'3000'}})
 await find(render(),n=>n.type==='input'&&n.props.type==='file').props.onChange({target:{files:[{}]}})
 await findClickable(render(),'Créer le plat').props.onClick()
 assert.equal(calls[0].kind,'create');assert.equal(Object.hasOwn(calls[0].payload,'category'),false)
 find(render(),n=>n.props?.label==='Modifier').props.onClick()
 const category=find(render(),n=>n.type==='select'&&Array.isArray(n.props.children)&&n.props.children.some(c=>c?.props?.value==='MAIN_COURSE'))
 category.props.onChange({target:{value:''}})
 await findClickable(render(),'Enregistrer').props.onClick()
 assert.equal(calls[1].kind,'update');assert.equal(calls[1].payload.category,null)
})
