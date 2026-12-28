// Moteur React minimal pour exécuter le vrai code d'une page (ses propres
// useState/useRef/useEffect, et le gestionnaire retrouvé dans son JSX réel)
// sans DOM, jsdom ni react-test-renderer - aucun des trois n'est une
// dépendance de ce projet. Rappeler render() rejoue les hooks dans le même
// ordre sur des cellules persistantes, ce qui approxime un vrai nouveau rendu.
function createFakeReact() {
  let hookIndex = 0
  const cells = []
  function cell(i, init) {
    if (i >= cells.length) cells[i] = { value: typeof init === 'function' ? init() : init }
    return cells[i]
  }
  const react = {
    useState(init) {
      const i = hookIndex++
      const c = cell(i, init)
      return [c.value, updater => { c.value = typeof updater === 'function' ? updater(c.value) : updater }]
    },
    useRef(init) {
      const i = hookIndex++
      return cell(i, () => ({ current: init })).value
    },
    useMemo(fn, deps) {
      const i = hookIndex++
      const c = cell(i, () => ({ deps: undefined, result: undefined }))
      if (!c.value.deps || !deps || deps.some((d, idx) => d !== c.value.deps[idx])) {
        c.value.deps = deps; c.value.result = fn()
      }
      return c.value.result
    },
    useCallback(fn, deps) { return react.useMemo(() => fn, deps) },
    useEffect(fn, deps) {
      const i = hookIndex++
      const c = cell(i, () => ({ deps: undefined }))
      const changed = !c.value.deps || !deps || deps.length !== c.value.deps.length || deps.some((d, idx) => d !== c.value.deps[idx])
      if (changed) { c.value.cleanup?.(); c.value.deps = deps; c.value.cleanup = fn() }
    },
  }
  function render(Component, props) {
    hookIndex = 0
    return Component(props || {})
  }
  return { react, render }
}

function createJsxRuntime() {
  function build(type, props) { return { type, props: props || {} } }
  return { jsx: build, jsxs: build, Fragment: Symbol('Fragment') }
}

function flattenText(node) {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(flattenText).join('')
  if (node && typeof node === 'object' && node.props) return flattenText(node.props.children)
  return ''
}

// Déniche, dans l'arbre rendu, le premier élément cliquable dont le texte ou
// le `title` contient `needle` (ex. un bouton d'actualisation n'a qu'une
// icône, son seul texte identifiant est son `title`) - seule façon
// d'atteindre un vrai gestionnaire de la page sans DOM ni moteur de rendu.
function findClickable(node, needle) {
  if (node == null || typeof node !== 'object') return null
  if (Array.isArray(node)) {
    for (const child of node) { const found = findClickable(child, needle); if (found) return found }
    return null
  }
  if (node.props) {
    const matches = node.props.title === needle || flattenText(node.props.children).includes(needle)
    if (typeof node.props.onClick === 'function' && matches) return node
    return findClickable(node.props.children, needle)
  }
  return null
}

module.exports = { createFakeReact, createJsxRuntime, findClickable }
