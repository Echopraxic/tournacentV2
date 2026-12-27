"""Tournacent icon set. Run `python design/icons/draw.py` to rewrite svg/, then
`node design/icons/export.mjs` to rewrite the app and website images."""
import math,os,sys
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'svg')
F,S,L,C,M,G,GD='#1b5535','#b2cda0','#cfe0bb','#fcf4ce','#4a8259','#efcb5c','#a87f22'
def p(d,fill='none',st=None,w=0,extra=''):
    return f'<path d="{d}" fill="{fill}"'+(f' stroke="{st}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"' if st else '')+f'{extra}/>'
def circ(x,y,r,fill='none',st=None,w=0): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"'+(f' stroke="{st}" stroke-width="{w}"' if st else '')+'/>'
def rr(x,y,w,h,r): return f'M{x+r} {y}H{x+w-r}Q{x+w} {y} {x+w} {y+r}V{y+h-r}Q{x+w} {y+h} {x+w-r} {y+h}H{x+r}Q{x} {y+h} {x} {y+h-r}V{y+r}Q{x} {y} {x+r} {y}Z'
def sp(x,y,h,fill=C,k=.8):
    a,b=h*k/2,h/2; c=.13
    return p(f'M{x} {y-b:.1f}Q{x+a*c:.1f} {y-b*c:.1f} {x+a:.1f} {y}Q{x+a*c:.1f} {y+b*c:.1f} {x} {y+b:.1f}Q{x-a*c:.1f} {y+b*c:.1f} {x-a:.1f} {y}Q{x-a*c:.1f} {y-b*c:.1f} {x} {y-b:.1f}Z',fill)
def rays(x,y,spec,w=9,st=None):
    d=''.join(f'M{x+r0*math.cos(math.radians(a)):.1f} {y-r0*math.sin(math.radians(a)):.1f}L{x+r1*math.cos(math.radians(a)):.1f} {y-r1*math.sin(math.radians(a)):.1f}' for a,r0,r1 in spec)
    return p(d,'none',st or '#2f6b47',w)
def g(t,*c): return f'<g transform="{t}">'+''.join(c)+'</g>'
def svg(vb,*c): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{vb}" height="{vb}" viewBox="0 0 {vb} {vb}">'+''.join(c)+'</svg>\n'
def save(n,s): open(os.path.join(OUT,n+'.svg'),'w',encoding='utf-8').write(s)
KEY=C; K=48   # keyline stroke = 20 outline + 14 each side
def ring(key=True,face=S):
    return (circ(500,500,492,KEY) if key else '')+circ(500,500,478,F)+circ(500,500,456,C)+circ(500,500,434,F)+circ(500,500,415,face)

# ---- T from the logo, original 1254 coordinates
T='M388 475H866V603H840C828 560 800 532 752 532H688V840C688 880 705 896 742 900V922H512V900C550 896 567 880 567 840V532H503C455 532 425 560 412 603H388Z'
Tin='M405 588V492H849V588M583 548V850C583 880 575 896 560 905H694C678 896 670 880 670 850V548'
def Tee(face=C,depth=M,inner=True,o=36):
    ext='M388 475H866L894 497V625L866 631L840 603H752L716 560V840L742 900L772 928V950H540L512 922Z'
    return (p(T,F,F,o)+g('translate(28 28)',p(T,F,F,o))+g('translate(14 14)',p(T,F,F,o))
      +g('translate(22 22)',p(T,depth,depth,4))+p(T,F,F,16)+p(T,face)
      +(p(Tin,'none',M,6) if inner else ''))

# ---- trophy
CUP='M354 220C354 420 372 520 430 610C480 690 550 742 627 742C704 742 774 690 824 610C882 520 900 420 900 220Z'
HL='M322 348C336 302 312 270 278 270C226 270 206 322 211 380C219 468 288 536 348 582C394 618 414 650 397 670'
HR='M932 348C918 302 942 270 976 270C1028 270 1048 322 1043 380C1035 468 966 536 906 582C860 618 840 650 857 670'
RIM=rr(343,181,568,42,10); COL=rr(557,745,140,35,14)
STEM='M577 780H677C677 830 702 865 760 886H494C552 865 577 830 577 780Z'
PLATE='M500 884H754C772 884 780 900 780 926H474C474 900 482 884 500 884Z'
PLINTH=rr(438,926,378,128,8); FOOT=rr(410,1050,434,46,14)
def trophy(face=S,light=C,shade=F,gold=False):
    allp=[CUP,RIM,COL,STEM,PLATE,PLINTH,FOOT]
    k=''.join(p(d,KEY,KEY,K) for d in allp)+''.join(p(d,'none',KEY,94) for d in(HL,HR))
    h=''.join(p(d,'none',F,66)+p(d,'none',face,27) for d in(HL,HR))
    h+=g('translate(-6 -3)',p(HL,'none',light,11))+g('translate(6 -3)',p(HR,'none',light,11))
    md=GD if gold else '#3a7350'
    b=''.join(p(d,face,F,20) for d in allp)
    b+=p('M370 236H384C387 420 404 510 455 594C486 645 520 678 556 700C500 684 458 650 424 600C374 520 368 400 370 236Z',light)
    b+=p('M392 236H400C402 420 420 510 466 585C428 530 392 440 392 236Z',light)
    b+=p('M884 236H866C866 400 852 510 802 590C770 640 735 672 690 700C745 690 795 650 826 604C876 526 886 410 884 236Z',md)
    b+=p(rr(355,193,544,12,5),light)+p('M570 757H684V764H570Z',light)
    b+=p('M590 792H606C604 830 590 856 560 874H524C566 856 588 830 590 792Z',light)
    b+=p('M664 792H652C654 830 668 856 694 876H716C684 856 666 830 664 792Z',md)
    b+=p('M492 912C494 902 500 896 512 896H640L600 906C560 908 520 908 510 914Z',light)
    b+=p(rr(458,946,338,96,4),F)+p(rr(484,958,286,82,4),light)
    b+=p(rr(422,1062,410,9,4),light)+p(rr(446,1072,386,13,3),md)
    r=[(a,75,175 if a%90 else 0) for a in ()]
    spec=[(35,75,205),(50,65,220),(66,75,185),(114,75,185),(130,65,220),(145,75,205),(-28,75,180),(-45,75,195),(-65,75,185),(-115,75,185),(-135,75,195),(-152,75,180),(0,80,118),(180,80,118),(90,98,125),(-90,98,125)]
    b+=rays(627,458,spec,9,GD if gold else '#2f6b47')+sp(627,458,168)+sp(627,287,60)+sp(627,630,58)+sp(462,453,58)+sp(792,453,58)
    return g('translate(-127 -138)',k,h,b)
save('trophy-lg',svg(1000,trophy()))
save('trophy-won-lg',svg(1000,trophy('#efcb5c','#fdf0b8',F,True)))

# ---- waiting
def person(x,y,r,bw,by,bot,sw=20):
    B=f'M{x-bw} {bot}V{by+bw*.68:.0f}C{x-bw} {by+bw*.25:.0f} {x-bw*.55:.0f} {by} {x} {by}C{x+bw*.55:.0f} {by} {x+bw} {by+bw*.25:.0f} {x+bw} {by+bw*.68:.0f}V{bot}Z'
    HI=f'M{x-bw+16} {by+bw*.75:.0f}C{x-bw+16} {by+bw*.33:.0f} {x-bw*.5:.0f} {by+15} {x} {by+15}'
    a=r-14
    return p(B,S,F,sw)+p(HI,'none',C,8)+circ(x,y,r,S,F,sw)+p(f'M{x-a*.5:.0f} {y+a*.86:.0f}A{a} {a} 0 0 1 {x+a*.5:.0f} {y-a*.86:.0f}','none',C,8)
def waiting():
    c=''
    L=[(372,380,458,450),(330,437,392,467),(456,306,530,405),(526,277,569,388),(302,506,331,514)]
    c+=p(''.join(f'M{a} {b}L{x} {y}M{1254-a} {b}L{1254-x} {y}' for a,b,x,y in L),'none','#2f6b47',9)
    c+=sp(627,322,126,C,.72)+sp(434,382,54)+sp(819,382,54)
    c+=p('M200 818H1052V1100H200Z',F)
    c+=person(420,565,71,120,640,818)+person(832,565,71,120,640,818)
    c+=person(627,507,91,168,605,1000).replace('V1000Z','V860C795 960 720 1012 627 1012C534 1012 459 960 459 860Z',1)
    c+=circ(627,857,142,C,F,22)+p('M627 742V762M627 952V972M512 857H532M722 857H742','none',F,12)+p('M627 787V857L684 899','none',F,16)
    clip='<defs><clipPath id="w"><circle cx="626" cy="614" r="375"/></clipPath></defs>'
    return clip+ring()+g('translate(500 500) scale(1.112) translate(-626 -614)',f'<g clip-path="url(#w)">{c}</g>')
save('waiting-lg',svg(1000,waiting()))
def Tcoin(x,y,s): return g(f'translate({x} {y}) scale({s}) translate(-641 -712)',Tee())
def buyin():
    n=rr(100,300,700,390,26)
    def note(face):
        return p(n,face,F,20)+p(rr(130,330,640,330,12),'none',C,9)+p(rr(146,346,608,298,6),'none','#2f6b47',5)
    def keyed(d): return p(d,KEY,KEY,K)
    front=note(S)+f'<ellipse cx="450" cy="495" rx="112" ry="128" fill="{C}" stroke="{F}" stroke-width="14"/>'
    front+=rays(450,495,[(a,150,215) for a in(0,22,-22,158,180,202)],8)+sp(450,495,150,'#2f6b47')+sp(200,400,56)+sp(700,400,56)+sp(200,590,56)
    coin=circ(715,665,222,KEY)+circ(715,665,208,F)+circ(715,665,188,C)+circ(715,665,170,F)+circ(715,665,156,S)
    coin+=rays(715,665,[(a,112,140) for a in range(0,360,24)],7)+Tcoin(715,668,.42)
    return g('translate(18 28)',g('rotate(-11 450 495) translate(20 -70)',keyed(n),note(M)),keyed(n),front,coin)
save('buy-in-lg',svg(1000,buyin()))
Z=[(560,-20),(515,170),(565,290),(465,450),(545,590),(465,760),(520,1020)]
def cracked():
    z='L'.join(f'{x} {y}' for x,y in Z)
    base=ring()+rays(500,500,[(a,322,382) for a in range(8,360,16) if a not in(24,40,136,152,248,296)],9)+Tcoin(500,512,1.08)+sp(312,615,72)+sp(700,625,72)
    L_=f'M{z}L-40 1020L-40 -20Z'; R_=f'M{z}L1040 1020L1040 -20Z'
    d=f'<defs><clipPath id="cl"><path d="{L_}"/></clipPath><clipPath id="cr"><path d="{R_}"/></clipPath></defs>'
    edge=f'M{z}'
    half=lambda i:f'<g clip-path="url(#{i})">{base}<clipPath id="{i}c"><circle cx="500" cy="500" r="478"/></clipPath><g clip-path="url(#{i}c)">{p(edge,"none",C,54)}{p(edge,"none",F,38)}</g></g>'
    out=d+g('translate(-10 0) rotate(-3 500 900)',half('cl'))+g('translate(10 0) rotate(3 500 900)',half('cr'))
    chip='M455 60L520 40L540 120L480 128Z'
    return g('translate(65 78) scale(.87)',out)+p('M476 74L532 62L540 122L492 130Z',KEY,KEY,30)+p('M476 74L532 62L540 122L492 130Z',S,F,14)
save('error-lg',svg(1000,cracked()))

# ---- app icons (opaque, full bleed)
def bg(c): return f'<rect width="1024" height="1024" fill="{c}"/>'
def iconCoin():
    return bg(F)+circ(512,512,440,C)+circ(512,512,410,F)+circ(512,512,386,S)+rays(512,512,[(a,300,352) for a in range(0,360,15)],12)+g('translate(512 520) scale(1.12) translate(-641 -712)',Tee())
save('app-icon',svg(1024,iconCoin()))

# ---- mid tier: 48px stamps
def mix(a,b,t):
    A=[int(a[i:i+2],16) for i in(1,3,5)];B=[int(b[i:i+2],16) for i in(1,3,5)]
    return '#%02x%02x%02x'%tuple(round(x*t+y*(1-t)) for x,y in zip(A,B))
def stamp(ink,fn):
    t=mix(ink,C,.14); m=mix(ink,C,.42)
    P=lambda d,f=None,w=2.4: p(d,f or 'none',ink,w)
    return svg(48,f'<rect width="48" height="48" rx="10" fill="{t}"/>',fn(P,m,ink))
def m_trophy(P,m,k): return P('M15 14H10.5C10.5 20.5 12.5 24 17 25M33 14H37.5C37.5 20.5 35.5 24 31 25')+P('M14.5 11H33.5V20C33.5 27 29.5 31 24 31C18.5 31 14.5 27 14.5 20Z',m)+P('M24 31V36')+P(rr(16,35.5,16,3.5,1.2),m)+sp(24,20,11)
def m_buyin(P,m,k): return P(rr(8,13,27,17,2.5),m)+circ(19.5,21.5,4.2,C,k,2)+circ(33,31,8.2,C,k,2.4)+P('M29.6 28.4H36.4M33 28.4V34.4M31.4 34.6H34.6',w=2.2)
def m_invest(P,m,k): return P('M24 34V21')+P('M24 28C17.5 28 13 24.5 12.5 18C19.5 17.5 24 21 24 28Z',m)+P('M24 22C24 14.5 28.5 10.5 36 10C36 17.5 31.5 22 24 22Z',C)+P(rr(13,34,22,5,2.5),m)
def m_read(P,m,k): return P('M24 16C20.5 12.8 15.5 11.8 9 12.5V33.5C15.5 32.8 20.5 33.8 24 37C27.5 33.8 32.5 32.8 39 33.5V12.5C32.5 11.8 27.5 12.8 24 16Z',m)+P('M24 16V36.5')+P('M28.5 19.6C30.5 18.6 32.5 18.3 34.5 18.3M28.5 25.6C30.5 24.6 32.5 24.3 34.5 24.3',w=2)
def m_debt(P,m,k):
    A=P('M11 14H22.5L20 19.5L24.5 24L20.5 28.5L22 33H11Q8.5 33 8.5 30.5V16.5Q8.5 14 11 14Z',m)+P('M8.5 19.8H20',w=3)+P('M12.5 27.5H16',w=2)
    B=P('M27 14H37Q39.5 14 39.5 16.5V30.5Q39.5 33 37 33H26.5L25 28.5L29 24L24.5 19.5Z',m)+P('M25 19.8H39.5',w=3)
    return g('translate(-1.3 1.6) rotate(-5 16 24)',A)+g('translate(1.8 -.6) rotate(7 32 24)',B)
def m_cook(P,m,k): return P('M12.5 26.5H8.5M35.5 26.5H39.5',w=3)+P('M12.5 22H35.5V31.5Q35.5 37 30 37H18Q12.5 37 12.5 31.5Z',m)+P('M13.5 22C13.5 17 18 14.5 24 14.5C30 14.5 34.5 17 34.5 22Z',C)+circ(24,12,2.2,k)
TASK={'investment':('#0d5f63',m_invest),'reading':('#2e6b4a',m_read),'debt':('#a8460f',m_debt),'cooking':('#7a4a22',m_cook)}
for n,(k,f) in TASK.items(): save(f'task-{n}-md',stamp(k,f))
save('trophy-md',stamp(F,m_trophy)); save('buy-in-md',stamp(F,m_buyin))

# ---- small tier: 24px single ink
def small(ink):
    P=lambda d,w: p(d,'none',ink,w)
    star='M12 5.2Q12.35 8.15 14.8 8.6Q12.35 9.05 12 12Q11.65 9.05 9.2 8.6Q11.65 8.15 12 5.2Z'
    cup='M6.8 2.8H17.2V9.6C17.2 12.8 15.4 14.8 13.1 15.3V17.6H15.4Q16.8 17.6 16.8 19V21.2H7.2V19Q7.2 17.6 8.6 17.6H10.9V15.3C8.6 14.8 6.8 12.8 6.8 9.6Z'
    return {
     'trophy-sm':f'<path d="{cup}{star}" fill="{ink}" fill-rule="evenodd"/>'+P('M6.8 5H3.6C3.6 8.6 4.9 10.8 7.4 11.6M17.2 5H20.4C20.4 8.6 19.1 10.8 16.6 11.6',1.8),
     'home-sm':f'<path d="M12 3.4L21 11.2H18.8V20.2H14.4V15.6Q14.4 13.6 12 13.6Q9.6 13.6 9.6 15.6V20.2H5.2V11.2H3Z" fill="{ink}" stroke="{ink}" stroke-width="1.2" stroke-linejoin="round"/>',
     'tasks-sm':P('M3 5.8L4.9 7.7L8.4 3.9M3 12.6L4.9 14.5L8.4 10.7',2)+P('M12.2 6H21M12.2 12.8H21M12.2 19.4H21',2.4)+sp(5.6,19.3,6.4,ink,1),
     'notification-sm':g('translate(12 15.2) scale(.0292) translate(-627 -698)',p(T,ink))+sp(12,4.1,6.4,ink)}
for n,b in small(F).items(): save(n,svg(24,b))
os.makedirs(os.path.join(OUT,'cream'),exist_ok=True)
for n,b in small('#b2cda0').items(): save('cream/'+n,svg(24,b))

# ---- launch set: everything below derives from the app icon coin
def coinArt(): return iconCoin().replace(bg(F),'',1)
def around(k,body): return g(f'translate(512 512) scale({k}) translate(-512 -512)',body)
# Android shows a 66/108 safe circle (r=313 of 1024), so the r=440 coin is scaled to 308
save('adaptive-foreground',svg(1024,around(.7,coinArt())))
# Themed icons use only the alpha channel: one flat ring and one flat T
save('adaptive-monochrome',svg(1024,around(.7,circ(512,512,413,'none','#ffffff',54)+g('translate(512 512) scale(1.12) translate(-627 -698)',p(T,'#ffffff')))))
# Tight crop with the forest outer ring the medallions use, so the coin holds on cream
save('splash-icon',svg(1024,circ(512,512,508,F)+around(1.09,coinArt())))
save('notification-icon',svg(24,small('#ffffff')['notification-sm']))
# 16-48px: no rays, bevel or inner line
save('favicon',svg(1024,circ(512,512,508,F)+circ(512,512,412,S)+g('translate(512 530) scale(1.3) translate(-627 -698)',p(T,F,F,20))))

# ---- in-app set
# Glyphs on the 48 grid, used in task stamps and (scaled up) in challenge badges
def m_save(P,m,k): return P('M14 22H34V34Q34 38.5 29.5 38.5H18.5Q14 38.5 14 34Z',C)+P('M14 29H34V34Q34 38.5 29.5 38.5H18.5Q14 38.5 14 34Z',m)+P(rr(11.5,18.5,25,4,1.5),m)+circ(24,12,4.3,C,k,2.3)
def m_nospend(P,m,k): return P('M18.5 21V15.5A5.5 5.5 0 0 1 29.5 15.5V21')+P('M13.5 18H34.5L36.5 38H11.5Z',m)+p('M11 12L37.5 38.5','none',C,7)+P('M11 12L37.5 38.5',w=3)
def m_budget(P,m,k): return circ(22.5,25.5,12.5,C,k,2.4)+P('M22.5 25.5L13.8 34.4')+P('M25.5 22.5V10A12.5 12.5 0 0 1 38 22.5Z',m)
def m_track(P,m,k): return P('M13.5 9.5H34.5V38.5L31 35.8L27.5 38.5L24 35.8L20.5 38.5L17 35.8L13.5 38.5Z',m)+P('M18.5 16.5H29.5M18.5 22.3H29.5M18.5 28.1H25',w=2.4)
def m_sub(P,m,k): return P(rr(10,12.5,28,25.5,3),C)+P('M10 20.5V15.5Q10 12.5 13 12.5H35Q38 12.5 38 15.5V20.5Z',m)+P('M17 9.5V15M31 9.5V15',w=2.8)+P('M20 25.2L28 33.2M28 25.2L20 33.2',w=3)
def m_neg(P,m,k): return P('M11 10.5H27Q30 10.5 30 13.5V21.5Q30 24.5 27 24.5H18L13 29V24.5H11Q8 24.5 8 21.5V13.5Q8 10.5 11 10.5Z',C)+P('M22 19.5H37Q40 19.5 40 22.5V31Q40 34 37 34H35V38.5L30 34H22Q19 34 19 31V22.5Q19 19.5 22 19.5Z',m)+P('M24.6 26.8H24.7M29.5 26.8H29.6M34.4 26.8H34.5',w=3.2)
def m_custom(P,m,k): return circ(24,24,14,m,k,2.4)+sp(24,24,18,k)
for n,(k,f) in {'savings':('#6a5590',m_save),'no-spend':('#59650f',m_nospend),'budget':('#2f5f8a',m_budget),'tracking':('#7c3f72',m_track),'subscription':('#8e2a3c',m_sub),'negotiation':('#3b4391',m_neg),'custom':('#5b5e55',m_custom)}.items(): save(f'task-{n}-md',stamp(k,f))

# Challenge badges: one bold object in the coin frame, 48px and up
def b_shield(P,m,k):
    d='M24 8L37 12.3V23C37 31.2 31.5 36.7 24 39.8C16.5 36.7 11 31.2 11 23V12.3Z'
    return P(d,C)+p('M24 8L37 12.3V23C37 31.2 31.5 36.7 24 39.8Z',m)+P(d)+sp(24,23,17,k)
def b_lock(P,m,k): return P('M17 23V17.5A7 7 0 0 1 31 17.5V23',w=7)+p('M17 23V17.5A7 7 0 0 1 31 17.5V23','none',C,2.4)+P(rr(11.5,21.5,25,17,2.5),C)+p('M30.5 22.7H34Q35.3 22.7 35.3 24V36Q35.3 37.3 34 37.3H30.5Z',m)+circ(24,28.4,2.7,k)+P('M24 29V33.6',w=2.8)
def b_phone(P,m,k): return P('M14.3 10.2L18.6 9.8Q20.2 9.7 20.7 11.2L22.3 16Q22.7 17.4 21.6 18.4L18.9 20.7Q21.6 26 27.3 29.1L29.6 26.4Q30.6 25.3 32 25.7L36.8 27.3Q38.3 27.8 38.2 29.4L37.8 33.7Q37.3 38 33 37.7C21.3 36.8 11.2 26.7 10.3 15Q10 10.7 14.3 10.2Z',C)+P('M27 9.5A11.5 11.5 0 0 1 38.5 21M27 15.5A5.5 5.5 0 0 1 32.5 21',w=2.8)
def b_watch(P,m,k): return P('M20.5 7.8H27.5M24 8V13M33.8 15L36 12.8',w=3)+circ(24,26,13,C,k,2.4)+p('M24 14.2A11.8 11.8 0 0 1 24 37.8A16 16 0 0 0 24 14.2Z',m)+p('M26.2 17L18.6 27.2H23.2L21.6 35L29.4 24.6H24.7Z',k,k,1)
def b_verify(P,m,k): return g('translate(-3.5 -1.5)',m_track(P,C,k))+circ(33,32,7.6,m,k,2.4)+P('M29.4 32.2L32 34.8L36.6 29.6',w=2.8)
def badge(fn,m='#8fb286',s=17):
    P=lambda d,f=None,w=2.4: p(d,f or 'none',F,w)
    return svg(1000,ring(),g(f'translate(500 500) scale({s}) translate(-24 -24)',fn(P,m,F)))
for n,f,m in(('emergency-fund-sprint',b_shield,'#8fb286'),('no-spend-reset',b_lock,'#8fb286'),('debt-destroyer-sprint',m_debt,C),('investment-starter',m_invest,'#8fb286'),('bill-negotiation-blitz',b_phone,C),('mini-rate-check',b_watch,'#d9dfae'),('verified',b_verify,'#8fb286')): save('badge-'+n,badge(f,m))

# Rank medals and the completed-task coin, 28 to 48px
NUM={1:'M20.3 18.6L25.4 15.4V32M20.3 32.3H30.3',2:'M18.8 20.2C18.8 13.4 29.6 13.4 29.6 20C29.6 25 18.8 27.4 18.8 32.4H30.2',3:'M18.8 17.4C20.8 14.4 29.2 14.4 29.2 19.4C29.2 22.8 25.8 23.6 23.4 23.6C25.8 23.6 30 24.3 30 28.4C30 34.2 20.8 34.2 18.2 30.6'}
def medal(n,face,edge): return svg(48,circ(24,24,23,C)+circ(24,24,21.8,F)+circ(24,24,19.2,edge)+circ(24,24,16.6,face,F,1.4)+p(NUM[n],'none',F,3.6))
for n,a,b in((1,'#efcb5c','#fdf0b8'),(2,S,L),(3,C,'#e3d9a8')): save(f'rank-{n}-md',medal(n,a,b))
save('check-md',svg(48,circ(24,24,23,C)+circ(24,24,21.8,F)+circ(24,24,19.2,C)+circ(24,24,16.8,F)+p('M16.2 24.6L21.8 30.2L32.2 18.6','none',C,4)))

# Invite ticket: torn right edge, coin on the main part, sparkle on the stub
def ticket():
    d='M112 300H880L850 345L884 390L850 435L884 480L850 525L884 570L850 615L884 660L858 700H112V575A75 75 0 0 0 112 425Z'
    b=p(d,KEY,KEY,K)+p(d,S,F,20)+p('M146 334H838','none',C,10)+p('M146 666H838','none',M,10)
    b+=p('M640 348V384M640 420V456M640 492V528M640 564V600M640 636V656','none',F,12)
    b+=circ(388,500,140,F)+circ(388,500,126,C)+circ(388,500,112,F)+circ(388,500,102,L)+Tcoin(388,502,.29)
    return g('rotate(-9 500 500)',b+sp(742,500,130)+sp(556,410,50)+sp(222,592,50))
save('ticket-lg',svg(1000,ticket()))

# Prize pool: gold coins
def goldcoin(x,y,w=330,h=88):
    d=rr(x,y,w,h,26)
    n=''.join(f'M{x+w*t:.0f} {y+26}V{y+h-26}' for t in(.36,.5,.64,.78))
    return p(d,G,F,20)+p(f'M{x+34} {y+28}V{y+h-28}','none','#fdf0b8',14)+p(n,'none',GD,10)
def stack():
    L_=[(135+dx,y) for dx,y in((0,770),(14,682),(-8,594),(6,506),(-4,418))]; R_=[(520,770),(532,682)]
    k=''.join(p(rr(x,y,330,88,26),KEY,KEY,K) for x,y in L_+R_)+circ(690,470,214,KEY)
    top=circ(690,470,200,F)+circ(690,470,181,'#fdf0b8')+circ(690,470,164,F)+circ(690,470,150,G)+rays(690,470,[(a,110,134) for a in range(0,360,24)],7,GD)+Tcoin(690,473,.4)
    return g('translate(0 -40)',k+''.join(goldcoin(x,y) for x,y in L_+R_)+top+sp(300,310,120,G)+sp(180,250,60,G))
save('coin-stack-lg',svg(1000,stack()))

def small2(ink):
    P=lambda d,w: p(d,'none',ink,w)
    fill=lambda d: f'<path d="{d}" fill="{ink}" fill-rule="evenodd"/>'
    hole=lambda x,y,r: f'M{x-r} {y}A{r} {r} 0 1 0 {x+r} {y}A{r} {r} 0 1 0 {x-r} {y}Z'
    return {
     'wallet-sm':P('M4.4 5.3H17.6',2.4)+fill(rr(2.6,8.2,18.8,12.4,2.4)+hole(16.8,14.4,1.8)),
     'browse-sm':circ(12,12,9,'none',ink,2.3)+fill('M16.6 7.4L13.9 13.9L7.4 16.6L10.1 10.1Z'+hole(12,12,1.1)),
     'solo-sm':circ(12,7.2,4,ink)+fill('M4.4 20.6C4.4 15.7 7.5 12.9 12 12.9C16.5 12.9 19.6 15.7 19.6 20.6Z'),
     'group-sm':circ(12,7.2,3.4,ink)+circ(4.9,9.2,2.5,ink)+circ(19.1,9.2,2.5,ink)+fill('M6.5 20C6.5 15.3 8.6 12.4 12 12.4C15.4 12.4 17.5 15.3 17.5 20ZM.8 18.8C.8 14.9 2.3 13 4.9 13C5.7 13 6.4 13.2 7 13.5C5.6 15 5 16.8 4.9 18.8ZM23.2 18.8C23.2 14.9 21.7 13 19.1 13C18.3 13 17.6 13.2 17 13.5C18.4 15 19 16.8 19.1 18.8Z'),
     'clock-sm':circ(12,12,9,'none',ink,2.3)+P('M12 6.8V12L15.6 14.2',2.3),
     'cash-sm':fill(rr(1.8,5.6,20.4,12.8,2.2)+hole(12,12,3.3)+hole(5.4,12,1)+hole(18.6,12,1)),
     'hourglass-sm':P('M5.8 3.2H18.2M5.8 20.8H18.2',2.4)+fill('M7.2 4.4H16.8V7C16.8 9.5 15 10.8 13.3 12C15 13.2 16.8 14.5 16.8 17V19.6H7.2V17C7.2 14.5 9 13.2 10.7 12C9 10.8 7.2 9.5 7.2 7Z'),
     'join-sm':circ(9,7.6,3.8,ink)+fill('M1.8 20.4C1.8 15.8 4.8 13.1 9 13.1C13.2 13.1 16.2 15.8 16.2 20.4Z')+P('M19.2 6.4V13.2M15.8 9.8H22.6',2.3)}
for n,b in small2(F).items(): save(n,svg(24,b))
for n,b in small2('#b2cda0').items(): save('cream/'+n,svg(24,b))

# ---- hand-off: the app reads components/icons/artwork.ts, the website reads web/public/icons
import glob,json
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NOT_IN_APP={'app-icon','adaptive-foreground','adaptive-monochrome','favicon','notification-icon','notification-sm','trophy-md','buy-in-md','badge-verified'}
def art(want): return {n:open(q,encoding='utf-8').read().strip() for q in sorted(glob.glob(os.path.join(OUT,'*.svg'))) for n in[os.path.basename(q)[:-4]] if want(n)}
def record(name,d): return f'export const {name} = {{\n'+''.join(f"  '{n}': {json.dumps(x)},\n" for n,x in d.items())+'} as const;\n'
with open(os.path.join(ROOT,'components','icons','artwork.ts'),'w',encoding='utf-8',newline='\n') as f:
    f.write('// Generated by design/icons/draw.py. Do not edit by hand.\n\n'+record('ART',art(lambda n:n not in NOT_IN_APP and not n.endswith('-sm')))+'\n// Single-ink icons. Glyph swaps the ink for the color it is given.\n'+f"export const GLYPH_INK = '{F}';\n"+record('GLYPHS',art(lambda n:n not in NOT_IN_APP and n.endswith('-sm'))))
WEB=os.path.join(ROOT,'web','public','icons'); os.makedirs(WEB,exist_ok=True)
for n,x in art(lambda n:n.startswith('badge-') or n in('ticket-lg','trophy-lg','trophy-won-lg')).items(): open(os.path.join(WEB,n+'.svg'),'w',encoding='utf-8',newline='\n').write(x+'\n')
