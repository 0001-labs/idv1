export default {
  exports: {
    ids: { owned: true, files: ({ tree }) => tree('src', { skip: /\.test\.ts$/ }) },
  },
}
