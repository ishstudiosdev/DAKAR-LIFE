import { convertBuildingPack } from './building-pack.mjs';
const root=process.argv[2];if(!root)throw new Error('Pass the Textured Models directory');
await convertBuildingPack({root,modelDir:'Finished Textured Buildings/FBX',
 models:['1Story','2Story_Balcony','2Story_Columns','2Story_Sidehouse','2Story_Stairs','3Story_Small','4Story_Center','4Story_Wide_2Doors'],
 atlases:['Texture_Blue','Texture_DarkBlue','Texture_Green','Texture_Red','Texture_Yellow','Texture_Light','Texture_Light2','Texture_DarkPurple'],output:'public/models/buildings'});
