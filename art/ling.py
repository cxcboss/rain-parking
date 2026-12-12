"""Original Ling GT. Run Blender in a background, factory-startup session.
Distances in metres. Design coordinates are +Y up, -Z forward, axle midpoint
at the game origin. All parts share a pivot so the kit can change at runtime.
"""
import bpy
from math import pi, sin, cos, sqrt, exp
from pathlib import Path
from mathutils import Vector as V

root = Path(__file__).resolve().parent.parent
# Never clear a user's working scene. Only export this collection.
garage = bpy.data.collections.new('Ling GT')
bpy.context.scene.collection.children.link(garage)
parts = {}
materials = {}

def mat(k, col):
    key = f'{k}_{col:06x}'
    if key not in materials:
        m = bpy.data.materials.new(key)
        rgb = tuple((((col >> n) & 255) / 255)**2.2 for n in (16, 8, 0))
        m.diffuse_color = (*rgb, .58 if k == 16 else 1.)
        m.metallic = .48 if k in (1,3,15) else 0.
        m.roughness = .18 if k in (1,2,3,15,16) else .65
        materials[key] = m
    return materials[key]

paint = mat(15,0x13969a)
black, trim, rubber = mat(12,0x0c1018), mat(12,0x26303a), mat(4,0x10131a)
steel, satin = mat(3,0xbac6d3), mat(3,0x565f67)
glass, smoke = mat(16,0x152836), mat(2,0x0d1723)
head, fog = mat(6,0xc6edff), mat(7,0xe2f5ff)
tail, red, stop = mat(8,0xff162d), mat(12,0x580d20), mat(8,0x571423)
leather, wheel = mat(17,0xc19479), mat(18,0x23272d)
stripe = mat(19,0xeeeeee)
part = 'body'
def to_blender(p): return (p[0],-p[2],p[1])
def patch(nx,ny,fn,material,normal=None,smooth=True):
    pts,faces,mats,shade = parts.setdefault(part,([],[],[],[]))
    base=len(pts)
    points=[V(fn(i/nx,j/ny)) for j in range(ny+1) for i in range(nx+1)]
    pts.extend(to_blender(p) for p in points)
    flip=False
    if normal is not None:
        idx=(nx//2)+(ny//2)*(nx+1)
        a=points[idx]
        flip=(points[idx+1]-a).cross(points[idx+nx+1]-a).dot(V(normal))<0
    for j in range(ny):
        for i in range(nx):
            k=base+i+j*(nx+1)
            face=(k,k+1,k+2+nx,k+1+nx)
            faces.append(face[::-1] if flip else face)
            mats.append(material)
            shade.append(smooth)
def ball(center,scale,col,n=14,m=8):
    x,y,z=center
    a,b,c=scale
    patch(n,m,lambda u,v:(x+a*cos(u*2*pi)*sin(v*pi),y+b*cos(v*pi),z+c*sin(u*2*pi)*sin(v*pi)),col)
def tube(a,b,r,m,n=8):
    a,b=V(a),V(b)
    t=(b-a).normalized()
    side=t.orthogonal().normalized()
    up=t.cross(side)
    patch(n,1,lambda u,v:a.lerp(b,v)+r*(cos(u*2*pi)*side+sin(u*2*pi)*up),m)
def solid(center,size,col,bevel=.006,tilt=0):
    # The small machined parts get real bevels and face-weighted normals in Blender.
    boxes.append((part,center,size,col,bevel,tilt))
boxes=[]
def mix(a,b,t):return a+(b-a)*t
def clip(t):return max(0,min(1,t))
def ease(x):
    t=clip(x)
    return t*t*(3-2*t)
def peak(x):return exp(-x*x)

# Hermite loft stations. Surface width, crown, shoulder and crease heights
# can be adjusted independently at the cowl, haunch and bumper returns.
stations=[
 (-2.187,.786,.529,.532,.435),
 (-2.11,.829,.568,.603,.491),
 (-1.91,.886,.626,.710,.568),
 (-1.645,.915,.689,.798,.697),
 (-1.35,.925,.733,.841,.759),
 (-1.06,.901,.765,.831,.723),
 (-.78,.882,.784,.809,.733),
 (-.32,.876,.798,.808,.746),
 (.24,.882,.816,.837,.761),
 (.68,.902,.839,.906,.793),
 (1.11,.928,.863,.992,.846),
 (1.364,.936,.874,1.009,.859),
 (1.635,.924,.889,.987,.847),
 (1.885,.897,.923,.958,.836),
 (2.07,.852,.967,.948,.832),
 (2.15,.816,.976,.935,.814),
 (2.185,.791,.937,.900,.782)]
def profile(z,i):
    for k in range(len(stations)-1):
        if z<=stations[k+1][0]:break
    a,b=stations[k:k+2]
    p,q=stations[max(0,k-1)],stations[min(len(stations)-1,k+2)]
    span=b[0]-a[0]
    t=clip((z-a[0])/span)
    d0=(b[i]-p[i])/(b[0]-p[0])
    d1=(q[i]-a[i])/(q[0]-a[0])
    return mix(a[i],b[i],ease(t))+t*(1-t)*span*((1-t)*d0-t*d1)
nose,boot=stations[0][0],stations[-1][0]
def roll(z,u):
    return z+.152*clip((-z-1.58)/.607)**1.8*(.49*u*u+.51*u**6) - .183*clip((z-1.54)/.645)**1.6*(.42*u*u+.58*u**7)
def deck(z,u,h=0):
    w,crown,shoulder,belt=(profile(z,i) for i in range(1,5))
    t=abs(u)
    ridge=(shoulder-crown+.026)*peak((t-.78)/.235)
    rail=(shoulder-crown+.026)*peak(.22/.235)
    y=crown-.026*t*t+ridge-(crown-.026+rail-belt)*t**15
    # Longitudinal power creases fading out at the windscreen.
    y-=.037*clip((-z-2.074)/.113)**2.3*(1-.52*t*t)
    y+=.013*peak((t-.53)/.07)*peak((z+1.54)/.523)
    return (u*w,y+h,roll(z,t))
def flank(z,t,s,o=0):
    w,belt=profile(z,1),profile(z,4)
    d=min(abs(z+1.348),abs(z-1.292))
    opening=.342+sqrt(max(0,.379**2-d*d)) if d<=.379 else .149
    y=mix(belt,opening,t)
    v=belt-y
    arch=1-ease((d-.363)/.178)
    scallop=.034*peak((y-.336)/.139)*peak((z-.205)/.697)
    x=w+.011*sin(t*pi)-.013*t-(.05*ease((.33-y)/.19)+scallop)*(1-arch)
    x+=.015*peak((v-.085)/.054)*peak((z+.23)/.92)*ease(v/.045)
    return (s*(x+o),y,roll(z,1))
def side(z,y,s,o=.004):
    belt=profile(z,4)
    return flank(z,(belt-y)/(belt-.149),s,o)
def face(z,u,v,h=0):
    _,y,_=deck(z,u)
    x=flank(z,v,1)[0]*u
    y=mix(y,.149,v)
    if z>0:
        cut=.053*ease(v/.23)+.023*peak((y-.626)/.107)-.013*peak((y-.399)/.144)+.116*ease((.322-y)/.19)
        bed=(1-ease((abs(x)-.245)/.218))*(1-ease((abs(y-.459)-.085)/.086))
        depth=mix(roll(z,abs(u))-cut*(1-u**4)*ease(v/.1),2.098,bed)
    else:
        depth=roll(z,abs(u))+(.017*sin(v*pi)+.047*v**5+.029*(1-ease(v/.21)))*(1-u**4)*ease(v/.15)
    return (x,y,depth+h*(1 if z>0 else -1))
def panel(z,x,y,h=0):
    u=x/profile(z,1)
    return face(z,u,(deck(z,u)[1]-y)/(deck(z,u)[1]-.149),h)
def stations_between(a,b,n):return [mix(a,b,i/n) for i in range(n+1)]
zs=stations_between(nose,-1.731,13)
for axle in [-1.348,1.292]:
    zs += [axle-.379*cos(i*pi/28) for i in range(29)]+[axle+.382]
    if axle<0:zs+=stations_between(-.922,.910,24)
zs+=stations_between(1.704,2.08,15)+stations_between(2.096,boot,9)
zs=sorted(set(zs))
part='hood'
split=zs.index(-.922)
for name,span in [('hood',zs[:split+1]),('body',zs[split:])]:
    part=name
    patch(48,len(span)-1,lambda u,v:deck(span[round(v*(len(span)-1))],u*2-1),paint,(0,1,0))
    # Remove the crown beneath the glazing, keeping a narrow overlap under
    # the seals. A matte inner shelf hides the edge on the inside.
    pts,faces,mats,shade=parts[part]
    for i in range(len(faces)-1,-1,-1):
        cx,cz,_=map(lambda arr:sum(arr)*.25,zip(*(pts[j] for j in faces[i])))
        if -1.023 < -cz < 1.924 and abs(cx)<.749:
            faces.pop(i);mats.pop(i);shade.pop(i)
part='body'
for s in [-1,1]:
    patch(14,len(zs)-1,lambda u,v:flank(zs[round(v*(len(zs)-1))],u,s),paint,(s,0,0))
    def liner(u,v):
        x,y,z=flank(zs[round(v*(len(zs)-1))],1,s)
        return x-s*.23*u,y,z
    patch(1,len(zs)-1,liner,black,(0,-1,0))
for z in (nose,boot):
    part='hood' if z==nose else 'body'
    patch(48,14,lambda u,v:face(z,u*2-1,v),paint,(0,0,z))
part='body'
solid((0,.242,-.05),(1.376,.18,3.73),rubber,.028)

# Greenhouse is open beneath the glass. The crown and windows share the
# exact same rail. The pillars are separate strips of body-coloured metal.
def roof(t,u,h=0):
    z=-1.073+2.993*t
    f=sin(pi*t)**1.17
    w=.791-.2*f
    base=deck(z,.791/profile(z,1))[1]
    top=mix(.774,.925,t)+.502*sin(pi*t)**1.089+.063*sin(t*2*pi)
    edge=mix(base,top-.07,ease(f*2.6))
    height=mix(top,edge,abs(u)**2.55)
    return w*u,height+h,roll(z,abs(w*u/profile(z,1)))+(.083*(t*2-1))*(1-u*u)*(1-f)
def pane(t,v,s,o=0):
    z=-1.073+2.993*t
    x,y,h=roof(t,1)
    a,b,c=deck(z,.791/profile(z,1))
    return (s*(mix(a,x,v)+.019*sin(pi*v)*sin(pi*t)+o),mix(b-.011,y,v),mix(c,h,v))
for s in [-1,1]:
    patch(6,56,lambda u,v:roof(v,s*(.879+.121*u)),paint,(0,1,0))
    patch(1,48,lambda u,v:roof(v,s*(.853+.027*u),.001),black,(0,1,0))
    for a,b,material in [(0,.063,paint),(.063,.09,black),(.09,.48,glass),(.48,.504,black),(.504,.806,glass),(.806,.825,black),(.825,1,paint)]:
        part='glass' if material==glass else 'body'
        patch(max(3,round((b-a)*57)),6,lambda u,v:pane(mix(a,b,u),v,s),material,(s,0,0))
    part='body'
    for v0,v1,col in [(0,.061,black),(.02,.041,steel),(.931,1,black)]:
        patch(34,1,lambda u,v:pane(mix(.06,.84,u),mix(v0,v1,v),s,.004),col,(s,0,0))
for a,b,col in [(0,.012,black),(.012,.323,glass),(.323,.339,black),(.339,.548,smoke),(.548,.563,black),(.563,.964,glass),(.964,.978,black),(.978,1,paint)]:
    part='glass' if col==glass else 'body'
    patch(24,max(2,round(47*(b-a))),lambda u,v:roof(mix(a,b,v),(2*u-1)*.853),col,(0,1,0))
part='body'
patch(22,2,lambda u,v:roof(.897+v*.017,(2*u-1)*.31,.006),stop,(0,1,0))
# Quilted front seats, headrests and cockpit below the panoramic roof.
solid((0,.723,-.727),(1.567,.109,.541),black,.048)
solid((0,.927,-.567),(.423,.242,.035),trim,.016)
# Rear bench, door inserts and a satin trim line below each window.
solid((0,.73,1.065),(1.455,.32,.253),leather,.07,.196)
for s in (-1,1):
    solid((s*.676,.706,-.018),(.061,.127,1.604),leather,.026)
    tube((s*.701,.784,-.818),(s*.701,.802,.694),.012,trim)
solid((0,.413,.223),(1.47,.271,2.317),rubber,.036)
solid((0,.563,.223),(.307,.356,1.58),black,.045)
solid((0,.844,1.502),(1.547,.111,.857),rubber,.047)
for s in [-1,1]:
    x=s*.379
    solid((x,.82,.419),(.527,.525,.186),leather,.081,.19)
    solid((x,1.122,.472),(.31,.205,.151),leather,.06,.16)
    solid((x,.994,.509),(.18,.16,.056),black,.017)
    for d in [-1,1]:
        ball((x+d*.183,.857,.337),(.076,.216,.097),leather)
    solid((x,.921,1.119),(.308,.164,.186),leather,.046)
    solid((s*.738,.636,.035),(.126,.323,2.27),black,.044)
    for i in range(4):
        tube((x-.122,.795+i*.047,.314+i*.01),(x+.122,.795+i*.047,.314+i*.01),.003,trim,4)
patch(30,7,lambda u,v:(-.366+(.164+.018*cos(v*2*pi))*cos(u*2*pi),.899+(.164+.018*cos(v*2*pi))*sin(u*2*pi),-.386+.018*sin(v*2*pi)),wheel)
solid((-.366,.894,-.38),(.263,.103,.065),wheel,.024)
solid((0,1.077,-.495),(.268,.068,.042),black,.019)

# The two front lenses sweep up over the front arches. Separate dark gasket,
# projector barrels, eyebrow and lower running lights keep depth at low angles.
part='hood'
for s in [-1,1]:
    def eye(u,v,h=0):
        z=-2.147+.428*u+.045*v
        x=.358+.201*u+(.259-.029*u)*v+.026*sin(pi*u)
        return deck(z,s*x/profile(z,1),h)
    def lens(u,v,h):
        a=2*pi*u
        return eye(.5+.505*cos(a)*v,.5+.467*sin(a)*v-.052*cos(a)*v,h)
    patch(38,5,lambda u,v:lens(u,.001+v,.009),black,(0,1,0))
    patch(38,4,lambda u,v:lens(u,.001+.87*v,.014),smoke,(0,1,0))
    patch(28,2,lambda u,v:lens(.01+u*.474,.732+.165*v,.026),head,(0,1,0))
    patch(24,1,lambda u,v:lens(.498+.315*u,.772+.108*v,.023),head,(0,1,0))
    for j in range(3):
        def iris(u,v,h):
            return eye(.277+j*.197+.077*cos(2*pi*u)*v,.361+j*.013+.195*sin(2*pi*u)*v,h)
        patch(14,3,lambda u,v:iris(u,.01+v,.02),satin,(0,1,0))
        patch(14,3,lambda u,v:iris(u,.01+.81*v,.023),smoke,(0,1,0))
        patch(14,1,lambda u,v:iris(u,.56+.167*v,.027),head,(0,1,0))
    patch(1,23,lambda u,v:deck(-2.106+v*1.02,s*(.398+.247*v+.006*u),.0025),rubber,(0,1,0))
    patch(1,3,lambda u,v:deck(-2.079+.055*u+.027*v,s*.077*u,.005),steel,(0,1,0))
part='body'
for s in (-1,1):
    # Lower grille, shadowed side ducts, satin blades and parking sensors.
    def intake(u,v,o):
        return panel(nose,s*u*(.582-.133*v),.154+v*(.267-.05*u**3),o)
    patch(20,6,lambda u,v:intake(u,v,.012),black,(0,0,-1))
    for j in range(4):
        patch(16,1,lambda u,v:intake(.965*u,.132+j*.194+v*.051,.02),trim,(0,0,-1))
    def duct(u,v,o):
        return panel(nose,s*(.601-.102*v+u*(.16+.064*v)),.202+v*(.163+.119*u),o)
    patch(10,5,lambda u,v:duct(u,v,.011),black,(0,0,-1))
    patch(8,2,lambda u,v:duct(u,.748+.072*v,.015),head,(0,0,-1))
    for j in range(3):
        patch(8,1,lambda u,v:duct(.081+u*.78,.12+j*.18+.054*v,.022),satin,(0,0,-1))
    patch(22,2,lambda u,v:panel(nose,s*.776*u,.146+.049*u**4+.029*v,.025),trim,(0,0,-1))
    # Mirror caps with a stem, dark glass, lower cladding and turn strip.
    tube((s*.768,.821,-.715),(s*.854,.936,-.717),.027,rubber)
    ball((s*.853,.957,-.711),(.102,.06,.12),black,20)
    ball((s*.853,.974,-.723),(.101,.054,.112),paint,20)
    patch(18,4,lambda u,v:(s*(.851+.078*v*cos(2*pi*u)),.954+.041*v*sin(2*pi*u),-.6-.025*v**2),steel,(0,0,1))
    patch(14,1,lambda u,v:(s*(.852+.101*sin(pi*u*.56)),.957+.006*v,-.727-.113*cos(pi*u*.56)),head,(s,0,-1))
    # Door shut lines, flush pulls and concave rocker panels.
    for z in [-.883,.57]:
        patch(1,22,lambda u,v:side(z+.046*sin(v*pi)+.008*u,.222+v*(profile(z,4)-.223),s,.004),black,(s,0,0))
    for h,col in [(0,black),(.011,satin)]:
        patch(12,3,lambda u,v:side(.306+u*.162,.677+h+(.034-h*1.5)*v,s,.008+h*.5),col,(s,0,0))
    patch(24,4,lambda u,v:side(-.95+u*1.842,.127+v*(.075+.06*u**4),s,.041),black,(s,0,0))
    patch(24,1,lambda u,v:side(-.95+u*1.842,.158+.039*u**4+.011*v,s,.048),satin,(s,0,0))
    patch(14,3,lambda u,v:side(-.907+.148*u+.025*v,.52+.046*u-.136*v*(1-u**.75),s,.009),trim,(s,0,0))
    for axle in [-1.348,1.292]:
        def arch(u,v):
            a=pi*u
            r=.378+.021*v
            z=axle+r*cos(a)
            return (s*(profile(z,1)+.004*sin(v*pi)-.004*v),.342+r*sin(a),roll(z,1))
        patch(36,3,arch,paint,(s,0,0))
solid((0,.319,-2.17),(.477,.162,.048),black,.012)
# Tail lamp in a smoked recess. The red band lifts towards both corners and
# returns around 12 individual light guides on each side.
def light(x,offset=0,depth=.018):
    t=abs(x)/.777
    return panel(boot,x,.747+.074*t*t-.028*t**6+offset,depth)
def bezel(u,v):
    x=(u*2-1)*.784
    extent=sqrt(max(.01,1-clip((abs(x)-.727)/.057)**2))
    return light(x,-.031+extent*(v-.5)*(.136+.017*abs(x)),.009+.004*sin(pi*v))
patch(106,6,bezel,black,(0,0,1))
patch(62,2,lambda u,v:light((u*2-1)*.736,-.01+.021*v,.025),tail,(0,0,1))
for s in (-1,1):
    patch(15,2,lambda u,v:light(s*(.736+(.018+.015*v)*sin(pi*u)),(.031+.017*v)*cos(pi*u)-.033,.024),tail,(0,0,1))
    patch(20,1,lambda u,v:light(s*(.736-.348*u),-.075+.028*u*u+.013*v,.024),tail,(0,0,1))
    for i in range(12):
        patch(1,1,lambda u,v:light(s*(.447+i*.022+.014*u+.011*v),-.049+.031*v,.019),mat(5,0xb31420),(0,0,1))
    # Rear hatch cut, reversing lamps, outer reflectors and side air channels.
    patch(1,15,lambda u,v:deck(1.772+.411*v,s*(.784-.088*v+.007*u),.003),rubber,(0,1,0))
    def grille(u,v,h):
        return panel(boot,s*(.501+.235*u+.02*v),.337+.121*u**1.6+(.043+.036*u)*(v-.5)*(.31+.8*sin(pi*u)**.42),h)
    patch(16,3,lambda u,v:grille(u,v,.011),black,(0,0,1))
    patch(16,1,lambda u,v:grille(.04+.912*u,.682+.159*v,.017),mat(5,0xc32128),(0,0,1))
    patch(12,1,lambda u,v:grille(.067+.517*u,.194+.211*v,.019),fog,(0,0,1))
    for x in (.245,.397,.504):
        solid((s*x,.168,2.031-.087*x),(.021,.087,.227),black,.005)
    for x in (.403,.689):
        ball(panel(boot,x*s,.544,.002),(.011,.011,.006),trim,10,5)
    def diffuser(u,v,h):
        return panel(boot,s*u*(.744-.136*v),.139+(.167-.051*u**4)*v,h)
    patch(22,6,lambda u,v:diffuser(u,v,.022),black,(0,0,1))
    patch(22,1,lambda u,v:diffuser(u,.874+.057*v,.027),satin,(0,0,1))
    # The shut line returns under the recess. A satin bevel catches the
    # overhead strips while the body-colour face below it stays smooth.
    patch(34,1,lambda u,v:panel(boot,s*(.57*u),.337+.048*u**5+.006*v,.006),rubber,(0,0,1))
    patch(2,23,lambda u,v:panel(boot,s*(.57+.05*v+.006*u),.385+.287*v,.005),rubber,(0,0,1))
    patch(26,2,lambda u,v:panel(boot,s*(.209+.292*u),.557+.051*u-.036*u*u+.008*v,.008),satin,(0,0,1))
    # Raised ducktail with narrow black inset and a shallow channel under it.
    patch(44,4,lambda u,v:deck(2.101+.061*v,s*u*.86,.005+.019*sin(pi*v)*(1-u**5)),paint,(0,1,0))
    patch(44,1,lambda u,v:deck(2.164+.009*v,s*u*.86,.005),trim,(0,1,0))
    for i in range(3):
        patch(8,1,lambda u,v:grille(.64+.083*i+.036*u,.18+.39*v,.019),trim,(0,0,1))
    # Charge flap on the offside haunch.
    if s==1:
        patch(42,1,lambda u,v:side(1.59+(.124+.006*v)*cos(2*pi*u),.753+(.075+.006*v)*sin(2*pi*u),s,.006),rubber,(s,0,0))
solid((0,.46,2.092),(.479,.164,.04),black,.012)
solid((0,.553,2.103),(.462,.026,.03),trim,.006)
ball((0,.555,2.119),(.015,.015,.011),smoke)
for s in [-1,1]:solid((s*.151,.541,2.117),(.065,.007,.007),mat(5,0xf0f6ff),.002)
part='stripes'
for s in (-1,1):
    for x,w in ((.022,.128),(.169,.022)):
        patch(5,24,lambda u,v:deck(-2.18+1.1*v,s*(x+w*u)/profile(-2.18+1.1*v,1),.005),stripe,(0,1,0))
        part='livery'
        patch(5,12,lambda u,v:deck(1.931+.25*v,s*(x+w*u)/profile(1.931+.25*v,1),.005),stripe,(0,1,0))
        part='stripes'
part='livery'
for s in (-1,1):
    for i in range(3):
        patch(2,12,lambda u,v:side(.303+.13*i+.147*v+.063*u,.275+.371*v,s,.009),stripe,(s,0,0))
part='aero'
for s in (-1,1):
    solid((s*.488,1.018,1.932),(.036,.206,.108),trim,.008,-.2)
    solid((s*.79,1.142,1.93),(.026,.108,.23),black,.009)
    patch(24,2,lambda u,v:panel(nose,s*.764*u,.122+.038*u**4+.027*v,.051),black,(0,0,-1))
def wing(u,v,h):
    t=u*2-1
    return (t*.796,1.082+.047*v**2+.027*t**4+h,1.918+.186*v-.077*t*t)
for h in [0,.026]:patch(24,6,lambda u,v:wing(u,v,h),black,(0,h-.01,0))
for d in [0,1]:patch(24,1,lambda u,v:wing(u,d,v*.026),black,(0,0,2*d-1))

# Finish and export. Work only on objects created by this generator.
def mesh_object(name,mesh):
    obj=bpy.data.objects.new(name,mesh)
    garage.objects.link(obj)
    return obj

def export():
    import bmesh
    from mathutils import Matrix
    for name,(pts,faces,mats,shade) in parts.items():
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(pts,[],faces)
        obj=mesh_object(name,mesh)
        keys=list(dict.fromkeys(mats+[b[3] for b in boxes if b[0]==name]))
        for col in keys:mesh.materials.append(col)
        for poly,material,smooth in zip(mesh.polygons,mats,shade):
            poly.material_index=keys.index(material)
            poly.use_smooth=smooth
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00004)
        for group,p,dims,m,r,tilt in boxes:
            if group!=name:continue
            bit=bmesh.new()
            transform=Matrix.Translation(to_blender(p)) @ Matrix.Rotation(tilt,4,'X') @ Matrix.Diagonal((dims[0],dims[2],dims[1],1))
            bmesh.ops.create_cube(bit,size=1,matrix=transform)
            bmesh.ops.bevel(bit,geom=bit.edges[:],offset=min(r,min(dims)*.475),segments=3,affect='EDGES',profile=.5)
            verts={v:bm.verts.new(v.co) for v in bit.verts}
            for f in bit.faces:
                poly=bm.faces.new([verts[v] for v in f.verts])
                poly.material_index=keys.index(m)
                poly.smooth=len(f.verts)<4
            bit.free()
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_edges],context='VERTS')
        bm.to_mesh(mesh)
        bm.free()
        mesh.validate()
        mesh.update()
        print(name, len(mesh.vertices),len(mesh.polygons))
    bpy.ops.object.select_all(action='DESELECT')
    for obj in garage.objects:obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(root/'ling.glb'),export_format='GLB',use_selection=True,export_yup=True,export_normals=True,export_animations=False,export_cameras=False,export_lights=False,export_texcoords=False)
export()
