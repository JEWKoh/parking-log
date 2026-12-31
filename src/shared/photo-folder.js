// The name of the photo folder inside the app's document folder. No imports and CommonJS: Expo loads the
// config plugin as plain Node, which cannot read a .ts file. photo-folder.d.ts gives the types.
module.exports = { PHOTO_FOLDER: 'photos' };
