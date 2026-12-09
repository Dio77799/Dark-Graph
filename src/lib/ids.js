// Ids unicos aunque se creen varios en el mismo milisegundo (Date.now() solo no basta).
let counter = 0
export const makeId = (prefix) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`
