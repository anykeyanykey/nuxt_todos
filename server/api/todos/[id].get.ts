export default defineEventHandler((event) => {
  const id = getRouterParam(event, 'id') ?? ''

  return requireTodo(todoStore.findById(id))
})
