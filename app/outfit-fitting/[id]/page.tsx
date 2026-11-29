import {notFound} from 'next/navigation';
import OutfitStudyPreview from '@/components/outfit-study-preview';
const outfits:Record<string,{asset:string;mesh:string;label:string}>={
 wax:{asset:'wax-study',mesh:'WaxOutfitStudy',label:'robe en wax'},
 jilbab:{asset:'jilbab-study',mesh:'JilbabOutfitStudy',label:'jilbab olive'},
 'shopkeeper-a':{asset:'shopkeeper-a-study',mesh:'ShopkeeperAOutfitStudy',label:'ensemble fleuri'},
 'shopkeeper-b':{asset:'shopkeeper-b-study',mesh:'ShopkeeperBOutfitStudy',label:'ensemble pantalon'},
};
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;const outfit=outfits[id];if(!outfit)notFound();return <OutfitStudyPreview {...outfit}/>;}
