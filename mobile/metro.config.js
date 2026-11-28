// Metro : le modèle 3D du mannequin (body2.bin) est embarqué comme fichier de l'app (assets/viewer/).
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('bin');

module.exports = config;
