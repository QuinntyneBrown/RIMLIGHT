export function moduleId(file) {
  return file.split('/').pop().replace(/-.{8}\.js$/, '');
}
