"""Contact sheets from the actual browser renders, not substitute 3D renders.
Fixed crop comes from the observed DOM preview rect (362.5,313.5,814,620).
No retouching: copy the name and central model area at native pixel density.
"""
import bpy,os,json,numpy as np
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'art','characters','npc-cast-review')
def main():
    rows=json.load(open(os.path.join(OUT,'browser-loads.json')))
    for start in range(0,len(rows),8):
        canvas=np.zeros((1336,1200,4),np.float32);canvas[:,:,3]=1
        for cell,row in enumerate(rows[start:start+8]):
            image=bpy.data.images.load(os.path.join(OUT,row['id']+'.png'),check_existing=False)
            width,height=image.size;values=np.empty(width*height*4,np.float32);image.pixels.foreach_get(values)
            source=values.reshape(height,width,4)[::-1]
            assert width>=1000 and height>=950
            x=(cell%4)*300;y=(cell//4)*668
            canvas[y:y+44,x:x+300]=source[224:268,363:663]
            canvas[y+44:y+664,x:x+300]=source[314:934,620:920]
            bpy.data.images.remove(image)
        sheet=bpy.data.images.new('NPC_Browser_Review',width=1200,height=1336,alpha=True)
        sheet.pixels.foreach_set(canvas[::-1].ravel());sheet.file_format='PNG';sheet.filepath_raw=os.path.join(OUT,f'sheet-{start//8+1}.png');sheet.save();bpy.data.images.remove(sheet)
    print('RESULT',json.dumps({'actualBrowserModels':len(rows),'sheets':(len(rows)+7)//8}))
if __name__=='__main__':main()
