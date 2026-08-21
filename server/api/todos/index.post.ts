export default defineEventHandler(async (event) => {
  const draft = await readTodoDraft(event)

  setResponseStatus(event, 201)

  return todoStore.create(draft)
})
