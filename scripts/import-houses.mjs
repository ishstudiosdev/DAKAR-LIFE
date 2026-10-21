import { convertBuildingPack } from './building-pack.mjs';
const root=process.argv[2];if(!root)throw new Error('Pass the Buildings pack - Aug 2017 directory');
await convertBuildingPack({root,modelDir:'FBX',models:['House','House2','House3','House4','House5','Flat','Flat2'],
 atlases:['HouseTexture1','HouseTexture2','HouseTexture3','HouseTexture4'],defaultAtlas:'HouseTexture1',output:'public/models/houses'});
