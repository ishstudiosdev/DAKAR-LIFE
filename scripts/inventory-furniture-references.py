"""Private reference inventory: extract DBPF thumbnail resources, never model/texture assets.

Run from the repository root. Reference sheets stay in artifacts, outside public assets.
Catalog dimensions and descriptions are independent art-direction estimates in metres.
"""
from pathlib import Path
import io, json, re, struct, zipfile, zlib
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'artifacts/furniture'
PACKS = [('family', Path.home() / 'Downloads/SIXAMcc_LivingRoomForACozyFamily-CCPACK-V5.zip'), ('everyday', Path.home() / 'Downloads/simkoos IKEA Collection.zip')]

# Source phrase | original game name | category | width,height,depth | palette | independent modeling brief
FAMILY = '''Confort-LivingChair-1-Blanket|Courtyard draped armchair|seating|0.92,0.90,0.91|#a8a08e|Soft rounded upholstered armchair with separate woven throw
Confort-LivingChair-1-NoBlanket|Courtyard armchair|seating|0.92,0.90,0.91|#aaa48e|Cushioned rounded arms, deep seat and short timber feet
Confort-LivingChair-2|Teranga lounge chair|seating|0.86,0.84,0.88|#b8a187|Compact lounge chair with thick cushions and curved back
Confort-Loveseat|Teranga two seat sofa|seating|1.70,0.88,0.94|#aaa08c|Two cushioned seats, softly rolled arms, inset wooden feet
Confort-Sofa|Teranga family sofa|seating|2.34,0.90,0.96|#b2a28e|Three seat family sofa with shaped back cushions and piping
Decorative-Basket|Woven living room basket|decor|0.46,0.42,0.40|#a78355|Tapered basket with open rim and woven bands
Decorative-Blankets|Folded cotton throws|textile|0.48,0.16,0.36|#b6a48e|Stacked folded cotton blankets with bound edges
Decorative-Blanket-SofaBack|Indigo sofa back throw|textile|1.06,0.52,0.12|#51697b|Draped textile with soft folds and contrasting edge stitching
Decorative-Blanket-SofaSectional|Sand lounge throw|textile|0.78,0.14,1.06|#aa947a|Folded draping blanket for a seat or chaise
Decorative-Books-1|Evening reading stack|decor|0.30,0.16,0.23|#7c6f59|Three varied book covers, cream pages and offset spines
Decorative-Books-Candle|Reading books and candle|decor|0.32,0.28,0.25|#b0a58e|Stacked books with a ceramic candle cup
Decorative-Cushions|Family scatter cushions|textile|0.84,0.46,0.22|#a47757|Pair of soft plump cushions with contrasting seam edges
Decorative-Cushions-Single-1|Terracotta square cushion|textile|0.46,0.46,0.18|#ad765b|Rounded square cushion with stitched welt border
Decorative-Cushions-Single-2|Indigo bolster cushion|textile|0.54,0.32,0.18|#586f7a|Small rectangular cushion with tufted center
Decorative-Paintings|Dakar abstract wall pair|decor|1.10,0.80,0.05|#b79870|Two original abstract relief pictures in slim timber frames
Decorative-Plant-1|Living room rubber plant|plant|0.72,1.32,0.66|#6b7c58|Broad rounded leaves on branching stems in a ceramic pot
Decorative-Plant-2|Side table leafy plant|plant|0.44,0.62,0.42|#748057|Compact broadleaf plant in a ribbed earthenware pot
Decorative-Rug|Woven sand family rug|rug|2.40,0.018,1.80|#bbaa8d|Low woven cotton rug with narrow border and fringed ends
Kids-Rattle|Wooden baby rattle|toy|0.17,0.07,0.08|#ba9161|Rounded timber baby rattle with colored grip bands
Kids-Toy-1|Stacking ring toy|toy|0.20,0.26,0.20|#b58d63|Five rounded stacking rings on a timber base
Kids-Toy-2|Pull along animal toy|toy|0.29,0.22,0.14|#a57b56|Original rounded animal silhouette on four wooden wheels
Lighting-StandingLamp|Cotton shade floor lamp|lighting|0.46,1.64,0.46|#c4b69b|Warm linen shade above slender stem and weighted round foot
Pets-Bowl|Companion feeding bowl|pet|0.27,0.10,0.27|#878f79|Thick ceramic pet bowl with inset dark food surface
Pets-DogBed|Large companion cushion|pet|0.98,0.22,0.74|#a49781|Oval pet bed with raised padded surround and inset cushion
Pets-DogBedSmall|Small companion cushion|pet|0.64,0.18,0.48|#a49a86|Compact oval pet bed with padded rounded rim
Surface-CoffeeTable|Teranga low coffee table|table|1.18,0.42,0.65|#9f7955|Thick rounded timber top and sturdy tapered legs
Surface-TVStand|Teranga media sideboard|storage|1.76,0.54,0.42|#a17e59|Low timber cabinet with inset doors, open shelf and small pulls'''

EVERYDAY = '''ArtbuskeWaterCan|Balcony watering can|decor|0.34,0.29,0.15|#9e9f88|Rounded metal vessel with loop handle and long curved spout
AurdalClosetUnit|Apartment open wardrobe|storage|1.20,2.04,0.52|#c8c1af|Open wardrobe with hanging rail, folded linens and lower drawers
BettorpLamp|Pebble bedside lamp|lighting|0.21,0.28,0.21|#c6bca7|Rounded frosted globe on a compact sculpted base
BlasverkTableLamp|Mushroom reading lamp|lighting|0.32,0.39,0.32|#aa9878|Domed shade with cylindrical stem and broad round foot
BollbuskePlantPot|Balcony ceramic planter|plant|0.37,0.35,0.37|#a78569|Thick tapered ceramic pot with rolled lip and inset soil
BondskaretStandingRack|Apartment standing coat rack|storage|0.48,1.68,0.48|#7d8472|Slim trunk coat stand with rounded staggered hooks and broad foot
BrogrundCornerWallShelf|Bathroom corner shelves|storage|0.30,0.44,0.30|#9caaa4|Three quarter circle shelves joined by slender uprights
DoorMats|Welcome woven doormat|rug|0.80,0.018,0.48|#a68d68|Textured natural fiber mat with dark edge binding
DundergubbeMovingBoxLarge|Large moving carton|decor|0.60,0.42,0.42|#ac8b5e|Corrugated cardboard box with folded top flaps and paper tape
DundergubbeMovingBox|Small moving carton|decor|0.38,0.30,0.30|#b39468|Small taped cardboard carton with handhold cutouts
EkenabbenShelf|Apartment open bookcase|storage|0.82,1.62,0.34|#b0946f|Five open timber shelves with visible uprights and a few books
EnhetWallCabinet|Bathroom wall cupboard|storage|0.60,0.76,0.30|#bfc1b3|Wall cupboard with inset door, small handle and lower open shelf
FamnighjartaCushion|Heart scatter cushion|textile|0.45,0.42,0.17|#a46d62|Original softly scalloped heart cushion with piped border
FlottiljDeskLamp|Compact task desk lamp|lighting|0.21,0.45,0.30|#9c997f|Angled desk lamp with pivoted arm and shallow tapered shade
FraktaCarrierBag|Market carryall bag|decor|0.54,0.34,0.24|#536d7a|Soft reusable market tote with two loop straps and folded edges
IkornnesFloorMirror|Apartment standing mirror|mirror|0.52,1.60,0.40|#a78761|Tall round corner mirror in a timber frame with rear support
JattestaShelfUnit|Salon display shelving|storage|1.28,1.74,0.36|#9c8c72|Asymmetric open shelving with offset cubbies and slim uprights
JulesChairPlastic|Everyday molded desk chair|seating|0.52,0.83,0.54|#8b9b91|Rounded single shell chair over a five spoke rolling base
JulesChairWood|Everyday timber desk chair|seating|0.52,0.84,0.54|#a78961|Curved timber back and seat over a small rolling pedestal
KalasBowl|Family cereal bowl|kitchen|0.16,0.07,0.16|#b1a084|Thick softly rounded bowl with inset interior
KalasCutlery|Family cutlery set|kitchen|0.18,0.025,0.12|#a2aba0|Three rounded utensils arranged together on a small rest
KalasMug|Family drinking cup|kitchen|0.10,0.11,0.10|#aa9980|Simple rounded drinking cup with a thick rolled lip
KalasPlate|Family dinner plate|kitchen|0.23,0.025,0.23|#b6ae96|Shallow plate with raised rounded rim
KlunkaLaundryBasketSP13|Canvas laundry hamper|decor|0.40,0.58,0.36|#b9b09a|Soft canvas hamper with a rolled top and two fabric handles
KnoppangPhotoFrames|Family photo frame group|decor|0.68,0.48,0.05|#957b5f|Three slim timber frames with original abstract picture inserts
KopparbjorkVase|Sculpted terracotta vase|decor|0.22,0.34,0.22|#a87356|Bulbous clay vase with a narrow neck and gently uneven rim
LackCoffeeTable|Everyday low coffee table|table|0.98,0.42,0.56|#aa9579|Simple square edged low table with rounded edges and lower shelf
LackSideTable|Everyday side table|table|0.52,0.48,0.52|#b3a184|Compact four leg side table with a thick softened top
LackTVUnit|Everyday low media shelf|storage|1.24,0.38,0.38|#a99172|Low two tier media shelf with wide open storage bays
LackWallShelf|Everyday floating shelf|storage|1.05,0.055,0.25|#b29c7e|Thick timber wall shelf with softly beveled edges
LapplandTVStorageUnit|Apartment media wall|storage|1.86,1.48,0.40|#aa967b|Open cubby storage surrounding a central media bay
LedsjoWallLamp|Bathroom vanity lights|lighting|0.58,0.12,0.12|#bbb9a8|Row of three frosted bulbs mounted on a slender wall rail
LindbynMirror|Round hallway mirror|mirror|0.74,0.74,0.04|#817e70|Large round mirror with a thin dark metal frame
LindrandeHomeSculpt|Home shelf sculpture|decor|0.34,0.23,0.09|#a79376|Original three arch clay sculpture for a shelf or sideboard
MalmDresser|Apartment six drawer chest|storage|1.10,0.82,0.45|#a48b6d|Broad six drawer chest with recessed pulls and eased timber edges
MalmDressingTable|Apartment dressing table|table|1.08,0.76,0.44|#b4a48a|Slim dressing console with shallow drawer and squared legs
MalmDressingTableSP09|Compact dressing console|table|0.86,0.76,0.40|#b6a38a|Narrow dressing table with one drawer and a timber stretcher
NordliBedframe|Apartment storage double bed|bed|1.62,0.92,2.12|#ae9a7f|Timber platform bed with underbed drawers, pillows and folded duvet
OlivbladConsoleTable|Balcony plant console|table|0.92,0.72,0.32|#88917a|Slim metal console with two tray shelves and slender legs
PoangLivingChair|Timber sling lounge chair|seating|0.72,0.98,0.86|#ac9270|Original curved timber lounge frame with suspended upholstered cushion
TrindsnoFloorLamp|Paper lantern floor lamp|lighting|0.34,1.48,0.34|#c8bda2|Tall softly ribbed paper lantern on a small tripod base
TvarhandTableLamp|Timber task lamp|lighting|0.23,0.43,0.30|#ac9472|Timber angled support with dark conical shade and round base
UnderhallaWoodenBlocks|Wooden play blocks|toy|0.38,0.20,0.28|#b68c61|Scattered cubes, cylinders and arches with muted painted faces
UpplandLivingChair|Cotton slipcover armchair|seating|0.93,0.91,0.91|#bcb29c|Deep armchair with loose cotton cushion and softly shaped arms
UpplandLoveseat|Cotton slipcover loveseat|seating|1.72,0.91,0.94|#b4ab96|Two seat cotton sofa with loose cushions and short dark feet
UpplandSofa|Cotton slipcover sofa|seating|2.26,0.92,0.96|#bbb29c|Three seat sofa with deep padded arms and loose back cushions
Vasen|Clear flower vase|decor|0.17,0.27,0.17|#b5c2b6|Simple translucent cylindrical vase with a softly flared mouth
VikagrevstaDiningTable1x1|Square apartment dining table|table|0.80,0.76,0.80|#aa9170|Square timber dining table with eased corners and tapered legs
VikagrevstaDiningTable2x1|Family dining table|table|1.48,0.76,0.82|#a58a68|Four person timber table with rounded edge apron and tapered legs
VikagrevstaDiningTable3x1|Large family dining table|table|2.14,0.76,0.90|#a48a67|Six person timber dining table with substantial top and tapered legs
XLRugCollection|Large woven apartment rug|rug|3.00,0.018,2.10|#b6a285|Large natural weave rug with muted geometric border'''

def slug(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')

def records():
    result=[]
    for collection, archive in PACKS:
        names=[n for n in zipfile.ZipFile(archive).namelist() if n.endswith('.package')]
        for row in (FAMILY if collection=='family' else EVERYDAY).splitlines():
            phrase,name,category,dimensions,color,description=row.split('|')
            matches=[n for n in names if (n.rsplit('/',1)[-1] == 'SIXAMcc_CozyFamilyRoom-'+phrase+'.package' if collection=='family' else n.rsplit('/',1)[-1] == 'simkoosIKEA'+phrase+'Obj.package')]
            if len(matches)!=1: raise ValueError((phrase,matches))
            result.append(dict(id=slug(name),name=name,collection=collection,category=category,sourceFilename=matches[0].rsplit('/',1)[-1],dimensions=[float(v) for v in dimensions.split(',')],defaultColor=color,description=description))
    assert len(result)==78
    assert len({r['id'] for r in result})==78
    return result

def resource_entries(data):
    if data[:4]!=b'DBPF':return
    count=struct.unpack_from('<I',data,36)[0]
    offset=struct.unpack_from('<Q',data,64)[0]
    flags=struct.unpack_from('<I',data,offset)[0]
    cursor=offset+4
    shared={}
    for bit,key in [(1,'type'),(2,'group'),(4,'high')]:
        if flags&bit:shared[key]=struct.unpack_from('<I',data,cursor)[0];cursor+=4
    for _ in range(count):
        fields={}
        for key in ['type','group','high','low','offset','size','uncompressed']:
            if key in shared:fields[key]=shared[key]
            else:fields[key]=struct.unpack_from('<I',data,cursor)[0];cursor+=4
        fields['compression'],_=struct.unpack_from('<HH',data,cursor);cursor+=4
        fields['size']&=0x7fffffff
        yield fields

def thumbnail(data):
    # Sims object catalog thumbnails only. Other resources include copyrighted
    # model meshes and material textures and are deliberately never decompressed.
    candidates=[]
    types={0x3C1AF1F2,0x5B282D45,0xCD9DE247,0x8FFB80F6}
    inventory=[]
    for e in resource_entries(data):
        inventory.append({'type':hex(e['type']),'bytes':e['size'],'compression':hex(e['compression'])})
        if e['type'] not in types:continue
        blob=data[e['offset']:e['offset']+e['size']]
        if e['compression']==0x5a42:
            try:blob=zlib.decompress(blob)
            except zlib.error:continue
        for signature in [b'\x89PNG\r\n\x1a\n',b'\xff\xd8\xff']:
            start=blob.find(signature)
            if start<0:continue
            try:
                im=Image.open(io.BytesIO(blob[start:]));im.load()
                if im.width>=64 and im.height>=64:
                    candidates.append((im.width*im.height,im.convert('RGBA')))
            except Exception:pass
    return (max(candidates,key=lambda c:c[0])[1] if candidates else None),inventory

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT/'thumbnails').mkdir(exist_ok=True)
    catalog=records()
    archives={key:zipfile.ZipFile(path) for key,path in PACKS}
    report=[]
    for item in catalog:
        z=archives[item['collection']]
        filename=next(n for n in z.namelist() if n.endswith('/'+item['sourceFilename']) or n==item['sourceFilename'])
        im,resources=thumbnail(z.read(filename))
        thumb=OUT/'thumbnails'/f"{item['id']}.png"
        if im:im.save(thumb)
        report.append({**item,'thumbnail':thumb.relative_to(ROOT).as_posix() if im else None,'resourceTypes':sorted(set(r['type'] for r in resources))})
    (OUT/'source-inventory.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    # Backing JSON is original metadata only; source thumbnails never enter public/.
    (ROOT/'lib/furniture-catalog.json').write_text(json.dumps(catalog,indent=2),encoding='utf-8')
    ts='''import catalog from './furniture-catalog.json';

export type FurnitureCategory = 'seating' | 'table' | 'storage' | 'bed' | 'lighting' | 'plant' | 'rug' | 'decor' | 'textile' | 'pet' | 'toy' | 'kitchen' | 'mirror';
export type FurnitureDefinition = {
  id: string;
  name: string;
  collection: 'family' | 'everyday';
  category: FurnitureCategory;
  sourceFilename: string;
  dimensions: [number, number, number];
  defaultColor: string;
  description: string;
};

/** Original Dakar Life furniture briefs; source filenames identify private references only. */
export const FURNITURE_CATALOG = catalog as FurnitureDefinition[];
const furnitureById = new Map(FURNITURE_CATALOG.map((item) => [item.id, item]));
export function getFurnitureDefinition(id: string): FurnitureDefinition | undefined {
  return furnitureById.get(id.replace(/^furniture:/, ''));
}
'''
    (ROOT/'lib/furniture-catalog.ts').write_text(ts,encoding='utf-8')
    font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',16)
    small=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',12)
    sheets=[]
    for collection in ['family','everyday']:
        rows=[r for r in report if r['collection']==collection]
        if not any(r['thumbnail'] for r in rows):
            continue
        sheet=Image.new('RGB',(1200,((len(rows)+5)//6)*210+60),'#e7e1d4')
        draw=ImageDraw.Draw(sheet)
        draw.text((20,18),f'{collection.title()} reference thumbnails - private visual study only',font=font,fill='#34362f')
        for i,r in enumerate(rows):
            x=(i%6)*200;y=(i//6)*210+60
            draw.rounded_rectangle((x+5,y+3,x+195,y+202),radius=8,fill='#f7f5ef')
            if r['thumbnail']:
                im=Image.open(ROOT/r['thumbnail']).convert('RGBA');im.thumbnail((180,150))
                sheet.paste(im,(x+(200-im.width)//2,y+5+(150-im.height)//2),im)
            else:draw.text((x+25,y+65),'No catalog preview',font=small,fill='#8a806d')
            name=r['name']
            words=name.split();lines=['']
            for word in words:
                if len(lines[-1])+len(word)>25:lines.append(word)
                else:lines[-1]+=(' ' if lines[-1] else '')+word
            for j,line in enumerate(lines):draw.text((x+10,y+155+j*16),line,font=small,fill='#34362f')
        sheet.save(OUT/f'{collection}-reference-sheet.jpg',quality=90)
        sheets.append(str(OUT/f'{collection}-reference-sheet.jpg'))
    (OUT/'README.md').write_text('''# Furniture reference provenance

The inventory scans catalog-thumbnail resource types in user-provided Sims custom-content archives. These particular 78 packages contain no embedded catalog thumbnails, so no source contact sheets were produced. JPEG signatures in material resources are deliberately not used as thumbnail substitutes. No source mesh or material texture has been extracted, converted, or used in Dakar Life. If another source package contains a thumbnail, the script places that private reference outside the game public directory; those reference images must not be shipped as game art.

The 78 catalog briefs describe independently authored Dakar Life props with new names, estimated metre dimensions, a shared muted Dakar palette, and original geometry/materials. They cover the same general furnishing categories rather than claiming pixel-identical reproductions. Embedded source filenames are provenance metadata only, not product branding.

Source references: SIXAMcc_LivingRoomForACozyFamily-CCPACK-V5.zip (27 packages), simkoos IKEA Collection.zip (51 packages). Source rights remain with their respective creators. Runtime geometry and procedural textures are authored for Dakar Life.
''',encoding='utf-8')
    print(json.dumps({'catalog':len(catalog),'thumbnails':sum(bool(r['thumbnail']) for r in report),'collections':{'family':27,'everyday':51},'sheets':sheets}))

if __name__=='__main__':main()
