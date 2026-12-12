// Only these public aliases may be linked from the gallery.
export const galleryKeys = Object.freeze(['r', 'i', 'l', 'g', 'm', 's', 'c', 'e']);

export function route(search) {
  const params = new URLSearchParams(search);
  if (params.get('gallery') === '1' && !params.has('for') && !params.has('to')) {
    return 'gallery';
  }
  if (params.get('from') === 'gallery' && galleryKeys.includes(params.get('for')) &&
      !params.has('to')) return 'publicTree';
  return 'tree';
}
