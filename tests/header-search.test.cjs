const test=require('node:test')
const assert=require('node:assert/strict')
const compile=require('./helpers/compile.cjs')
const {createFakeReact,createJsxRuntime}=require('./helpers/fake-react.cjs')
function find(n,p){if(!n||typeof n!=='object')return null;if(Array.isArray(n)){for(const c of n){const v=find(c,p);if(v)return v}return null}return p(n)?n:find(n.props?.children,p)}
function mount(pathname='/'){
 const fake=createFakeReact(),query={query:'',setQuery:value=>{query.query=value}},routes=[];let closed=0
 const {HeaderSearchForm}=compile('components/layout/header-search-form.tsx',{
  react:fake.react,'react/jsx-runtime':createJsxRuntime(),
  'next/navigation':{useRouter:()=>({push:url=>routes.push(url)})},
  '@/lib/store/home-search':{useHomeSearchStore:selector=>selector(query)},
 })
 return{render:()=>fake.render(HeaderSearchForm,{pathname,onClose:()=>closed++}),query,routes,get closed(){return closed}}
}
test('home header input drives the existing home query without navigating',()=>{
 const h=mount();let tree=h.render()
 find(tree,n=>n.type==='input').props.onChange({target:{value:'riz'}})
 tree=h.render();assert.equal(h.query.query,'riz');assert.equal(find(tree,n=>n.type==='input').props.value,'riz')
 let prevented=false;tree.props.onSubmit({preventDefault(){prevented=true}})
 assert.equal(prevented,true);assert.deepEqual(h.routes,[]);assert.equal(h.closed,1);assert.equal(h.query.query,'riz')
})
test('Escape closes the header field without clearing search results',()=>{
 const h=mount();h.query.query='riz';const tree=h.render();let prevented=false
 tree.props.onKeyDown({key:'Escape',preventDefault(){prevented=true}})
 assert.equal(prevented,true);assert.equal(h.closed,1);assert.equal(h.query.query,'riz')
})
test('from another page a submitted search keeps Explorer query routing',()=>{
 const h=mount('/juna');let tree=h.render()
 find(tree,n=>n.type==='input').props.onChange({target:{value:'  riz & poisson  '}})
 tree=h.render();tree.props.onSubmit({preventDefault(){}})
 assert.deepEqual(h.routes,['/explorer?search=riz%20%26%20poisson']);assert.equal(h.query.query,'');assert.equal(h.closed,1)
})
test('closing the search field is explicit and preserves the query',()=>{
 const h=mount();h.query.query='riz';const tree=h.render()
 find(tree,n=>n.type==='button'&&n.props['aria-label']==='Fermer la recherche').props.onClick()
 assert.equal(h.closed,1);assert.equal(h.query.query,'riz')
})
