#define AD_CASSETTE 0
#define AD_DISK 1
#define AD_BOOK 2
#define AD_TICKET 3
#define AD_TOOL 4
#define AD_WIRE 5
#define AD_WEIGHT 6
#define AD_KEY 7
#define AD_BIRD 8
#define AD_PAPER 9
#define AD_CUP 10
#define AD_FLOWER 11
#define AD_LAMP 12

U0 AdRect(CDC *dc,I64 x,I64 y,I64 w,I64 h,I64 color)
{
  dc->color=color;GrRect(dc,x,y,w,h);
}

U0 AdLine(CDC *dc,I64 x,I64 y,I64 xx,I64 yy,I64 color)
{
  dc->color=color;GrLine(dc,x,y,xx,yy);
}

U0 AdOval(CDC *dc,I64 x,I64 y,I64 rx,I64 ry,I64 color)
{
  I64 i,w;
  dc->color=color;
  for (i=-ry;i<=ry;i++) {
    w=ToI64(Sqrt(ToF64(ry*ry-i*i))*rx/ry);
    GrLine(dc,x-w,y+i,x+w,y+i);
  }
}

U0 AdRoof(CDC *dc,I64 x,I64 y,I64 w,I64 h,I64 color)
{
  I64 i,span;
  dc->color=color;
  for (i=0;i<h;i++) {
    span=w*i/h;
    GrLine(dc,x-span/2,y+i,x+span/2,y+i);
  }
}

I64 ad_crown[48]={-35,29,-32,21,-26,20,-28,11,-20,8,-16,1,
      -5,3,2,-3,15,0,19,6,27,5,31,12,29,18,37,24,34,34,
      27,36,23,43,12,42,6,48,-4,43,-13,46,-20,40,-28,41,-31,34};
I64 ad_crown_lit[38]={-31,23,-24,23,-23,13,-15,12,-13,5,-4,7,
      3,1,13,3,16,12,26,9,27,16,19,21,12,19,8,26,-3,24,
      -10,31,-22,28,-25,33,-32,29};
I64 ad_trunk[38]={-4,26,4,28,3,47,14,38,18,37,7,52,5,69,
      8,78,17,82,5,81,0,76,-5,81,-14,82,-7,76,-5,62,
      -8,52,-20,44,-22,39,-6,48};
I64 ad_hill[40]={0,102,13,99,25,104,42,99,55,107,73,105,95,112,
      113,105,138,107,158,99,181,103,196,98,221,106,243,102,
      266,107,284,101,303,105,320,99,320,142,0,142};

U0 AdShape(CDC *dc,I64 x,I64 y,I64 scale,I64 *pts,I64 num,I64 color)
{//Integer scan conversion keeps every object on the same pixel grid.
  I64 i,j,yy,lo=200,hi=-200,cnt,k,at,cross[64];
  for (i=0;i<num;i++) {
    lo=MinI64(lo,pts[i*2+1]);hi=MaxI64(hi,pts[i*2+1]);
  }
  dc->color=color;
  for (yy=lo*scale;yy<=hi*scale;yy++) {
    cnt=0;
    for (i=0;i<num;i++) {
      j=(i+1)%num;
      if (pts[i*2+1]*scale<=yy<pts[j*2+1]*scale ||
	    pts[j*2+1]*scale<=yy<pts[i*2+1]*scale) {
	at=pts[i*2]*scale+(yy-pts[i*2+1]*scale)*
	      (pts[j*2]-pts[i*2])/(pts[j*2+1]-pts[i*2+1]);
	k=cnt++;
	while (k && cross[k-1]>at) {cross[k]=cross[k-1];k--;}
	cross[k]=at;
      }
    }
    for (i=0;i+1<cnt;i+=2) GrLine(dc,x+cross[i],y+yy,x+cross[i+1],y+yy);
  }
}

U0 AdCloud(CDC *dc,I64 x,I64 y,I64 color)
{
  AdRect(dc,x+7,y,22,3,color);AdRect(dc,x+3,y+3,36,4,color);
  AdRect(dc,x,y+7,47,3,color);AdRect(dc,x+9,y+10,31,2,color);
}

U0 AdGrass(CDC *dc,I64 x,I64 y,I64 color)
{
  AdLine(dc,x,y,x-2,y-4,color);AdLine(dc,x,y,x+3,y-3,color);
  AdLine(dc,x,y,x,y-6,color);
}

U0 AdTree(CDC *dc,I64 x,I64 feet,I64 size=1,Bool pine=FALSE)
{
  I64 i,top=feet-82*size;
  if (pine) {
    AdRect(dc,x-3*size,top+39*size,6*size,44*size,BROWN);
    for (i=0;i<4;i++) {
      AdRoof(dc,x,top+i*11*size,(22+i*11)*size,28*size,BLACK);
      AdRoof(dc,x-2*size,top+i*11*size,(18+i*10)*size,25*size,GREEN);
      AdLine(dc,x-6*size,top+22*size+i*11*size,
	    x-2*size,top+13*size+i*11*size,LTGREEN);
    }
  } else {
    AdShape(dc,x,top,size,ad_crown,24,BLACK);
    AdShape(dc,x-1,top-1,size,ad_crown,24,GREEN);
    AdShape(dc,x,top,size,ad_crown_lit,19,LTGREEN);
    AdShape(dc,x,top,size,ad_trunk,19,BLACK);
    AdShape(dc,x+size,top-size,size,ad_trunk,19,BROWN);
    AdLine(dc,x,feet-5*size,x-2*size,feet-21*size,DKGRAY);
    AdLine(dc,x-2*size,feet-21*size,x-2*size,feet-40*size,DKGRAY);
    AdLine(dc,x+2*size,feet-28*size,x+3*size,feet-49*size,LTGRAY);
    for (i=0;i<22;i++) {
      AdRect(dc,x-22*size+i*17%43*size,
	    top+5*size+i*11%29*size,3*size,size,GREEN);
    }
  }
}

U0 AdRock(CDC *dc,I64 x,I64 y,I64 w=15,I64 h=9)
{
  I64 i,j;
  dc->color=BLACK;
  for (i=0;i<h;i++) {
    j=MinI64(w/2,w/4+i);
    GrLine(dc,x-j,y-h+i,x+j,y-h+i);
  }
  dc->color=DKGRAY;
  for (i=1;i<h-1;i++) {
    j=MinI64(w/2-1,w/4+i-1);
    GrLine(dc,x-j,y-h+i,x+j,y-h+i);
  }
  AdLine(dc,x-w/4,y-h+1,x+w/4,y-h+1,LTGRAY);
  AdLine(dc,x-w/4,y-h+1,x-w/2+2,y-4,LTGRAY);
  AdLine(dc,x+1,y-h+3,x+4,y-3,BLACK);
}

U0 AdWindow(CDC *dc,I64 x,I64 y,I64 w,I64 h,Bool night=FALSE)
{
  I64 sky=CYAN;
  if (night) sky=BLUE;
  AdRect(dc,x-2,y-2,w+4,h+5,BROWN);
  AdRect(dc,x,y,w,h,BLACK);
  AdRect(dc,x+2,y+2,w-4,h-4,sky);
  AdRect(dc,x+2,y+h-12,w-4,10,GREEN);
  AdRect(dc,x+w/2,y+1,2,h-2,LTGRAY);
  AdRect(dc,x+1,y+h/2,w-2,2,LTGRAY);
  AdRect(dc,x-4,y+h+1,w+8,3,LTGRAY);
  if (night) AdRect(dc,x+6,y+6,2,2,WHITE);
}

U0 AdDoor(CDC *dc,I64 x,I64 feet,I64 color=BROWN)
{
  AdRect(dc,x-16,feet-63,32,63,BLACK);
  AdRect(dc,x-14,feet-61,28,61,color);
  AdRect(dc,x-11,feet-57,22,24,BLACK);
  AdRect(dc,x-10,feet-56,20,22,color);
  AdRect(dc,x-11,feet-27,22,21,BLACK);
  AdRect(dc,x-10,feet-26,20,19,color);
  AdRect(dc,x+9,feet-31,2,2,YELLOW);
  AdRect(dc,x-18,feet,36,3,LTGRAY);
}

U0 AdDesk(CDC *dc,I64 x,I64 feet,I64 w=54)
{
  AdRect(dc,x-w/2,feet-31,w,5,BLACK);
  AdRect(dc,x-w/2+1,feet-30,w-2,3,BROWN);
  AdLine(dc,x-w/2+3,feet-31,x-w/2+10,feet-37,LTGRAY);
  AdLine(dc,x-w/2+10,feet-37,x+w/2-3,feet-37,LTGRAY);
  AdRect(dc,x-w/2+8,feet-36,w-11,5,BROWN);
  AdLine(dc,x+w/2-3,feet-36,x+w/2-1,feet-31,BLACK);
  AdRect(dc,x-w/2+3,feet-26,5,26,BROWN);
  AdRect(dc,x-w/2+3,feet-26,1,26,BLACK);
  AdRect(dc,x+w/2-8,feet-26,5,26,BROWN);
  AdRect(dc,x+w/2-8,feet-26,1,26,BLACK);
  AdRect(dc,x-w/2+8,feet-26,w-16,7,BROWN);
  AdLine(dc,x-w/2+10,feet-23,x+w/2-10,feet-23,BLACK);
  AdRect(dc,x-2,feet-23,4,1,YELLOW);
  AdRect(dc,x-w/2+3,feet-2,6,2,BLACK);
  AdRect(dc,x+w/2-8,feet-2,6,2,BLACK);
}

U0 AdMonitor(CDC *dc,I64 x,I64 feet,Bool temple=FALSE)
{
  I64 i,screen=BLACK;
  if (temple) screen=BLUE;
  AdRect(dc,x-14,feet-27,28,22,BLACK);
  AdRect(dc,x-13,feet-26,26,20,LTGRAY);
  AdRect(dc,x-10,feet-23,20,13,screen);
  AdLine(dc,x-10,feet-23,x+9,feet-23,DKGRAY);
  AdRect(dc,x-4,feet-5,8,3,DKGRAY);
  AdRect(dc,x-11,feet-2,22,2,LTGRAY);
  AdRect(dc,x+9,feet-8,1,1,LTGREEN);
  if (temple) {
    AdRect(dc,x-8,feet-21,16,1,WHITE);
    AdRect(dc,x-8,feet-19,7,7,WHITE);
    AdRect(dc,x+1,feet-19,7,7,WHITE);
    AdRect(dc,x-7,feet-17,5,1,BLUE);
  } else {
    for (i=0;i<3;i++) AdRect(dc,x-8,feet-21+i*3,11-i*2,1,LTGREEN);
    AdRect(dc,x-8,feet-12,2,1,LTGREEN);
  }
}

U0 AdKeyboard(CDC *dc,I64 x,I64 y)
{
  I64 i,j;
  AdRect(dc,x-15,y,30,7,BLACK);AdRect(dc,x-14,y+1,28,5,LTGRAY);
  for (j=0;j<2;j++)
    for (i=0;i<9;i++) AdRect(dc,x-12+i*3,y+1+j*2,2,1,DKGRAY);
  AdRect(dc,x-5,y+5,10,1,DKGRAY);
}

U0 AdComputer(CDC *dc,I64 x,I64 feet,Bool temple=FALSE)
{
  AdDesk(dc,x,feet,62);AdMonitor(dc,x,feet-31,temple);
  AdKeyboard(dc,x,feet-35);
  AdRect(dc,x+34,feet-42,15,42,BLACK);
  AdRect(dc,x+35,feet-41,13,40,LTGRAY);
  AdRect(dc,x+37,feet-37,9,2,BLACK);
  AdRect(dc,x+37,feet-32,9,2,DKGRAY);
  AdRect(dc,x+44,feet-24,1,2,LTGREEN);
  AdRect(dc,x+37,feet-10,1,7,DKGRAY);
  AdRect(dc,x+40,feet-10,1,7,DKGRAY);
  AdRect(dc,x+43,feet-10,1,7,DKGRAY);
}

U0 AdMicro(CDC *dc,I64 x,I64 feet,Bool apple=FALSE)
{
  I64 i,j;
  AdDesk(dc,x,feet,62);AdMonitor(dc,x,feet-31);
  AdRect(dc,x-19,feet-37,38,11,BLACK);
  AdRect(dc,x-18,feet-36,36,9,BROWN);
  AdRect(dc,x-17,feet-36,34,2,LTGRAY);
  for (j=0;j<3;j++)
    for (i=0;i<10;i++)
      AdRect(dc,x-16+i*3,feet-33+j*2,2,1,BLACK);
  AdRect(dc,x-9,feet-28,16,1,BLACK);
  AdRect(dc,x+15,feet-35,1,1,RED);
  if (apple) {
    AdRect(dc,x+31,feet-42,22,13,BLACK);
    AdRect(dc,x+32,feet-41,20,11,LTGRAY);
    AdRect(dc,x+34,feet-36,16,2,BLACK);
    AdRect(dc,x+42,feet-37,2,4,DKGRAY);
  } else {
    AdRect(dc,x-10,feet-54,20,13,LTBLUE);
    AdRect(dc,x-8,feet-52,16,9,BLUE);
  }
}

U0 AdShelf(CDC *dc,I64 x,I64 feet,I64 w=46)
{
  I64 i,j,color;
  AdRect(dc,x-w/2,feet-72,w,72,BLACK);
  AdRect(dc,x-w/2+2,feet-70,w-4,68,BROWN);
  for (j=0;j<3;j++) {
    AdRect(dc,x-w/2+5,feet-67+j*22,w-10,18,BLACK);
    for (i=0;i<(w-12)/5;i++) {
      color=LTGRAY;
      switch ((i+j)%5) {
	case 0: color=BLUE;break;
	case 1: color=RED;break;
	case 2: color=GREEN;break;
	case 3: color=BROWN;break;
      }
      AdRect(dc,x-w/2+6+i*5,feet-64+j*22,4,15-i%3,color);
      AdRect(dc,x-w/2+7+i*5,feet-61+j*22,2,1,YELLOW);
    }
    AdRect(dc,x-w/2+2,feet-47+j*22,w-4,2,LTGRAY);
  }
}

U0 AdChair(CDC *dc,I64 x,I64 feet,I64 color=RED)
{
  AdRect(dc,x-10,feet-32,20,18,BLACK);
  AdRect(dc,x-8,feet-30,16,14,color);
  AdRect(dc,x-11,feet-16,22,5,BLACK);
  AdRect(dc,x-9,feet-15,18,3,color);
  AdRect(dc,x-8,feet-11,3,11,BROWN);
  AdRect(dc,x+5,feet-11,3,11,BROWN);
  AdRect(dc,x-6,feet-29,1,11,LTGRAY);
}

U0 AdPlant(CDC *dc,I64 x,I64 feet)
{
  I64 i;
  AdLine(dc,x,feet-9,x,feet-35,GREEN);
  for (i=0;i<4;i++) {
    AdLine(dc,x,feet-12-i*5,x-9+i,feet-22-i*4,GREEN);
    AdLine(dc,x,feet-12-i*5,x+9-i,feet-22-i*4,LTGREEN);
    AdRect(dc,x-9+i,feet-22-i*4,5,2,GREEN);
    AdRect(dc,x+5-i,feet-22-i*4,5,2,LTGREEN);
  }
  AdRect(dc,x-7,feet-11,14,3,BROWN);
  AdRect(dc,x-5,feet-8,10,8,RED);
  AdLine(dc,x-5,feet-8,x+4,feet-8,LTRED);
}

U0 AdFence(CDC *dc,I64 x,I64 y,I64 w)
{
  I64 i;
  AdRect(dc,x,y-15,w,3,LTGRAY);AdRect(dc,x,y-5,w,3,LTGRAY);
  for (i=0;i<w;i+=11) {
    AdRect(dc,x+i,y-21,4,24,WHITE);
    AdRect(dc,x+i+1,y-24,2,3,WHITE);
    AdRect(dc,x+i+3,y-21,1,24,DKGRAY);
  }
}

U0 AdHouse(CDC *dc,I64 x,I64 feet,I64 w=94,I64 wall=LTGRAY)
{
  I64 i;
  AdRect(dc,x-w/2,feet-59,w,59,BLACK);
  AdRect(dc,x-w/2+2,feet-57,w-4,55,wall);
  AdRoof(dc,x,feet-91,w+14,34,BLACK);
  AdRoof(dc,x-1,feet-89,w+9,29,RED);
  for (i=0;i<4;i++)
    AdLine(dc,x-(i+1)*10,feet-82+i*7,x+(i+1)*10,feet-82+i*7,BROWN);
  AdRect(dc,x+w/2-24,feet-93,9,18,DKGRAY);
  AdWindow(dc,x-w/2+10,feet-48,22,21);
  AdWindow(dc,x+w/2-33,feet-48,22,21);
  AdDoor(dc,x,feet,BROWN);
  AdRect(dc,x-w/2-2,feet,w+4,3,DKGRAY);
}

U0 AdSky(CDC *dc,I64 sky=CYAN,I64 ground=GREEN)
{
  AdRect(dc,0,0,320,112,sky);AdRect(dc,0,112,320,88,ground);
  AdCloud(dc,26,16,WHITE);AdCloud(dc,195,27,WHITE);
  AdShape(dc,0,0,1,ad_hill,20,GREEN);
}

U0 AdFloor(CDC *dc,I64 wall=LTGRAY,I64 floor=BROWN)
{
  I64 i,j,y;
  AdRect(dc,0,0,320,128,wall);AdRect(dc,0,128,320,72,floor);
  AdRect(dc,0,0,13,124,DKGRAY);AdRect(dc,307,0,13,124,DKGRAY);
  AdRect(dc,13,0,294,10,WHITE);AdRect(dc,13,10,294,2,BLACK);
  AdRect(dc,13,102,294,22,BROWN);
  AdRect(dc,13,102,294,2,BLACK);AdRect(dc,13,103,294,1,LTGRAY);
  for (i=18;i<307;i+=16) AdLine(dc,i,105,i,123,BLACK);
  AdRect(dc,0,124,320,4,BLACK);AdRect(dc,0,125,320,2,BROWN);
  for (i=0;i<28;i++) {
    AdLine(dc,i,0,i,146-i*18/28,DKGRAY);
    AdLine(dc,319-i,0,319-i,146-i*18/28,DKGRAY);
  }
  AdLine(dc,0,146,28,128,BLACK);AdLine(dc,319,146,291,128,BLACK);
  for (i=0;i<5;i++) {
    y=133+i*11+i*i;
    AdLine(dc,0,y,319,y,DKGRAY);
    for (j=0;j<4;j++) {
      AdLine(dc,j*91+i%2*37,y,j*91+i%2*37,y+10+i*2,DKGRAY);
    }
  }
}

U0 AdBrick(CDC *dc,I64 x,I64 y,I64 w,I64 h,I64 color)
{
  I64 i,j;
  AdRect(dc,x,y,w,h,color);
  for (j=0;j<h;j+=9) {
    AdLine(dc,x,y+j,x+w-1,y+j,BLACK);
    for (i=0;i<w;i+=19)
      AdLine(dc,x+i+j/9%2*9,y+j,x+i+j/9%2*9,y+MinI64(j+8,h-1),BLACK);
  }
}

U0 AdColumn(CDC *dc,I64 x,I64 feet,I64 h=81)
{
  AdRect(dc,x-9,feet-h,18,5,BLACK);
  AdRect(dc,x-8,feet-h+1,16,3,WHITE);
  AdRect(dc,x-6,feet-h+5,12,h-10,LTGRAY);
  AdRect(dc,x-4,feet-h+5,2,h-10,WHITE);
  AdRect(dc,x+3,feet-h+5,2,h-10,DKGRAY);
  AdRect(dc,x-9,feet-5,18,5,BLACK);
  AdRect(dc,x-8,feet-4,16,3,WHITE);
}

U0 AdPrinter(CDC *dc,I64 x,I64 feet)
{
  I64 i;
  AdDesk(dc,x,feet,64);
  AdRect(dc,x-24,feet-56,48,25,BLACK);
  AdRect(dc,x-22,feet-54,44,21,LTGRAY);
  AdRect(dc,x-18,feet-57,29,4,BLACK);
  AdRect(dc,x-16,feet-69,25,12,WHITE);
  for (i=0;i<3;i++) AdRect(dc,x-12,feet-66+i*3,15,1,BLUE);
  AdRect(dc,x-18,feet-44,36,3,BLACK);
  AdRect(dc,x-13,feet-42,25,13,WHITE);
  AdRect(dc,x-9,feet-39,17,1,BLUE);
  AdRect(dc,x-9,feet-35,17,1,RED);
  AdRect(dc,x+17,feet-50,2,2,LTGREEN);
}

U0 AdBench(CDC *dc,I64 x,I64 feet)
{
  AdDesk(dc,x,feet,72);
  AdRect(dc,x-27,feet-54,31,23,BLACK);
  AdRect(dc,x-26,feet-53,29,21,DKGRAY);
  AdRect(dc,x-23,feet-50,19,13,BLACK);
  AdLine(dc,x-22,feet-42,x-18,feet-42,LTGREEN);
  AdLine(dc,x-18,feet-42,x-16,feet-47,LTGREEN);
  AdLine(dc,x-16,feet-47,x-12,feet-39,LTGREEN);
  AdLine(dc,x-12,feet-39,x-9,feet-42,LTGREEN);
  AdLine(dc,x-9,feet-42,x-5,feet-42,LTGREEN);
  AdRect(dc,x-1,feet-46,2,2,WHITE);
  AdRect(dc,x-1,feet-39,2,2,WHITE);
  AdRect(dc,x+10,feet-33,20,3,GREEN);
  AdRect(dc,x+13,feet-36,8,3,BLACK);
  AdLine(dc,x+14,feet-32,x+20,feet-25,YELLOW);
  AdLine(dc,x+20,feet-25,x+28,feet-25,YELLOW);
}

U0 AdObjectDraw(CDC *dc,I64 kind,I64 x,I64 feet,I64 tick)
{
  I64 i,y=feet-10;
  switch (kind) {
    case AD_CASSETTE:
      AdRect(dc,x-7,y,14,9,BLACK);AdRect(dc,x-6,y+1,12,7,LTGRAY);
      AdRect(dc,x-4,y+3,3,2,BLACK);AdRect(dc,x+2,y+3,3,2,BLACK);
      AdLine(dc,x-3,y+7,x+3,y+7,BLUE);
      break;
    case AD_DISK:
      AdRect(dc,x-5,y,11,11,BLACK);AdRect(dc,x-4,y+1,9,9,BLUE);
      AdRect(dc,x-3,y+1,6,3,LTGRAY);AdRect(dc,x-2,y+6,4,4,WHITE);
      break;
    case AD_BOOK:
      AdRect(dc,x-6,y-1,12,12,BLACK);AdRect(dc,x-5,y,10,9,RED);
      AdRect(dc,x-4,y,1,9,LTRED);AdRect(dc,x-2,y+3,5,1,YELLOW);
      AdRect(dc,x-4,y+9,9,1,WHITE);
      break;
    case AD_TICKET:
      AdRect(dc,x-9,y+2,18,7,WHITE);AdRect(dc,x-6,y+3,9,1,RED);
      AdRect(dc,x-6,y+6,9,1,BLUE);AdRect(dc,x+5,y+3,1,5,DKGRAY);
      break;
    case AD_TOOL:
      AdLine(dc,x-5,y+9,x+5,y-1,BLACK);
      AdLine(dc,x-4,y+9,x+6,y-1,LTGRAY);
      AdRect(dc,x+1,y-3,6,4,DKGRAY);AdRect(dc,x+3,y-4,2,3,BLACK);
      break;
    case AD_WIRE:
      for (i=0;i<3;i++) {
	AdLine(dc,x-7,y+i*2,x-3,y+6+i,RED);
	AdLine(dc,x-3,y+6+i,x+4,y+5+i,YELLOW);
      }
      break;
    case AD_WEIGHT:
      AdRect(dc,x-1,y-2,2,4,YELLOW);AdOval(dc,x,y+5,5,5,BROWN);
      AdRect(dc,x-2,y+2,1,6,YELLOW);
      break;
    case AD_KEY:
      dc->color=YELLOW;GrCircle(dc,x-4,y+3,3);
      AdLine(dc,x-1,y+3,x+7,y+3,YELLOW);
      AdRect(dc,x+4,y+3,1,3,YELLOW);AdRect(dc,x+7,y+3,1,3,YELLOW);
      break;
    case AD_BIRD:
      AdRect(dc,x-4,y+4,8,4,BROWN);AdRect(dc,x+2,y+1,5,5,BROWN);
      AdRect(dc,x+5,y+2,1,1,BLACK);AdRect(dc,x+7,y+3,3,1,YELLOW);
      AdRect(dc,x-1,y+5,4,2,LTGRAY);AdLine(dc,x-4,y+5,x-8,y+2,BLACK);
      AdLine(dc,x,y+8,x-1,y+10,BLACK);
      if (tick%30<10) AdLine(dc,x,y+4,x-3,y-1,LTGRAY);
      break;
    case AD_PAPER:
      AdRect(dc,x-5,y-2,11,13,WHITE);
      for (i=0;i<3;i++) AdRect(dc,x-3,y+1+i*3,7,1,BLUE);
      break;
    case AD_CUP:
      AdRect(dc,x-4,y+1,8,8,LTGRAY);AdRect(dc,x-3,y+2,6,2,BLACK);
      AdRect(dc,x+4,y+3,3,4,WHITE);AdRect(dc,x+4,y+4,2,2,BLACK);
      break;
    case AD_FLOWER:
      AdLine(dc,x,y+3,x,y+10,GREEN);AdLine(dc,x,y+7,x+4,y+5,LTGREEN);
      AdRect(dc,x-4,y,9,3,LTRED);AdRect(dc,x-1,y-3,3,9,LTRED);
      AdRect(dc,x-1,y,3,3,YELLOW);
      break;
    case AD_LAMP:
      AdRect(dc,x-6,y+9,12,2,BLACK);
      AdLine(dc,x,y+9,x-2,y-5,DKGRAY);
      AdLine(dc,x-2,y-5,x+5,y-12,DKGRAY);
      AdRoof(dc,x+6,y-14,15,7,GREEN);
      AdRect(dc,x+1,y-7,11,1,YELLOW);
      break;
  }
}

U8 *ad_terry_front[36]={
      "      hhhhhh        ",
      "    hhHHHHHHhh      ",
      "   hhHHHHHHHHhh     ",
      "   hHHsssssHHHh     ",
      "  hhHsssssssHHhh    ",
      "   hHss0ss0ssHh     ",
      "  hhHssssssssHhh    ",
      "   hHsssSssssHh     ",
      "  hhHssssssssHhh    ",
      "   hHHss00ssHHh     ",
      "   hhHHsssHHHhh     ",
      "    hHHHHHHHHh      ",
      "    hhHHHHHHhh      ",
      "    wwhHHHHhww      ",
      "   wwwwwsswwwww     ",
      "  wwwwwwwwwwwwww    ",
      "  w2wwwwwwwww2ww    ",
      "  w2wwwwwwwww2ww    ",
      "  w2wwwwwwwww2ww    ",
      "  sSwwwwwwwww2ss    ",
      "  sSwwwwwwwww2ss    ",
      "  sSwwwwwwwww2ss    ",
      "  sSwwwwwwwww2ss    ",
      "  sSwwwwwwwww2ss    ",
      "   S0000000000s     ",
      "    BBBBBBBBBB      ",
      "    BbbBBbbBBB      ",
      "    BbbB BbbBB      ",
      "    BbbB BbbBB      ",
      "    BbbB BbbBB      ",
      "    BbbB BbbBB      ",
      "    BbbB BbbBB      ",
      "    BBBB BBBBB      ",
      "    BBBB BBBBB      ",
      "   00000 000000     ",
      "   00000 000000     "};
U8 *ad_terry_side[36]={
      "      hhhhhh        ",
      "    hhHHHHHHh       ",
      "    hHHHHHHHHh      ",
      "   hhHHHssHHHHh     ",
      "    hHHsssssHHh     ",
      "    hHs0ssssHHhh    ",
      "   hhHssssssHHHh    ",
      "   sssssSsssHHHhh   ",
      "    HsssssssHHHh    ",
      "    Hss00ssHHHHhh   ",
      "    HHsssHHHHHHh    ",
      "    hHHHHHHHHHHh    ",
      "     hHHHHHHHHhh    ",
      "     whHHHHHHhw     ",
      "     wwsswwwwww     ",
      "    wwwwwwwwwwww    ",
      "    w2wwwww22www    ",
      "    w2wwwww22www    ",
      "    w2wwwww22www    ",
      "    w2wwwwwSssww    ",
      "    w2wwwwwSssww    ",
      "    w2wwwwwSssww    ",
      "    w2wwwwwSssww    ",
      "    w2wwwwwSssww    ",
      "    0000000Sss00    ",
      "    BBBBBBBBBBBB    ",
      "     BBbbBBbbBB     ",
      "     BBbbBBbbBB     ",
      "     BBbbBBbbBB     ",
      "     BBbbBBbbBB     ",
      "     BBbbBBbbBB     ",
      "     BBbbBBbbBB     ",
      "     BBBBBBBBBB     ",
      "     BBBBBBBBBB     ",
      "    0000000000      ",
      "   00000000000      "};

U0 AdPersonDraw(CDC *dc,I64 x,I64 feet,I64 face,I64 step,I64 age)
{
  I64 i,j,c,px,py,w,h,dy=0,color,hair=BROWN,lit=DKGRAY;
  U8 *row;
  if (age==2) {hair=DKGRAY;lit=LTGRAY;}
  if (step%4==1 || step%4==3) dy=-1;
  AdOval(dc,x,feet,7,2,BLACK);
  for (i=0;i<36;i++) {
    row=ad_terry_front[i];
    if (face==1 || face==2) row=ad_terry_side[i];
    for (j=0;j<20;j++) {
      c=row[j];color=-1;
      switch (c) {
	case '0': color=BLACK;break;
	case 'H': color=hair;break;
	case 'h': color=BLACK;break;
	case 's': color=LTGRAY;break;
	case 'S': color=BROWN;break;
	case 'w': color=WHITE;break;
	case '2': color=LTGRAY;break;
	case 'B': color=BLUE;break;
	case 'b': color=LTBLUE;break;
      }
      if (face==3 && i<14 && color>=0) {
	color=hair;
	if (j%5==1 && i>3) color=lit;
      }
      if (!age && i>=9 && i<14 && (c=='H' || c=='h')) {
	color=LTGRAY;
	if (j<6 || j>12) color=-1;
      }
      if (color>=0) {
	px=j*6/5-12;
	w=(j+1)*6/5-j*6/5;
	py=i*7/6;h=(i+1)*7/6-py;
	if (face==2) px=12-j*6/5-w;
	if (i>=27) {
	  if (step%4==1) {if (j<9) px-=2;else px+=2;}
	  if (step%4==3) {if (j<9) px+=1;else px-=1;}
	}
	if (age==2 && c=='H' && j%4==1 && i>1) color=LTGRAY;
	AdRect(dc,x+px,feet-41+py+dy,w,h,color);
      }
    }
  }
}

U0 AdRug(CDC *dc,I64 x,I64 y,I64 w,I64 h,I64 color)
{
  I64 i;
  AdRect(dc,x,y,w,h,BLACK);AdRect(dc,x+2,y+2,w-4,h-4,color);
  AdRect(dc,x+5,y+5,w-10,1,LTGRAY);
  AdRect(dc,x+5,y+h-6,w-10,1,LTGRAY);
  for (i=6;i<w-5;i+=7) {
    AdRect(dc,x+i,y+8,2,2,LTGRAY);AdRect(dc,x+i,y+h-10,2,2,LTGRAY);
  }
  for (i=3;i<w;i+=4) {
    AdLine(dc,x+i,y-2,x+i,y,LTGRAY);
    AdLine(dc,x+i,y+h-1,x+i,y+h+2,LTGRAY);
  }
}

U0 AdCurtain(CDC *dc,I64 x,I64 y,I64 w,I64 h,I64 color=BLUE)
{
  I64 i;
  AdRect(dc,x-5,y-5,w+10,3,BROWN);
  AdRect(dc,x-4,y-2,10,h+8,color);
  AdRect(dc,x+w-6,y-2,10,h+8,color);
  for (i=0;i<3;i++) {
    AdLine(dc,x-3+i*3,y-1,x-3+i*3,y+h+4,BLACK);
    AdLine(dc,x+w-5+i*3,y-1,x+w-5+i*3,y+h+4,BLACK);
  }
  AdRect(dc,x-4,y+h/2,10,2,YELLOW);
  AdRect(dc,x+w-6,y+h/2,10,2,YELLOW);
}

U0 AdBed(CDC *dc,I64 x,I64 feet)
{
  I64 i;
  AdRect(dc,x-35,feet-41,75,9,BLACK);
  AdRect(dc,x-33,feet-39,71,5,BROWN);
  AdRect(dc,x-34,feet-32,69,29,BLACK);
  AdRect(dc,x-33,feet-31,67,26,BLUE);
  AdRect(dc,x-31,feet-30,22,12,WHITE);
  AdRect(dc,x-10,feet-31,44,27,LTCYAN);
  AdRect(dc,x-10,feet-13,44,9,CYAN);
  for (i=0;i<7;i++) AdRect(dc,x-8+i*6,feet-29,2,17,WHITE);
  AdRect(dc,x-37,feet-43,4,45,BROWN);
  AdRect(dc,x+35,feet-43,4,45,BROWN);
  AdRect(dc,x-37,feet-43,4,4,LTGRAY);
  AdRect(dc,x+35,feet-43,4,4,LTGRAY);
  AdLine(dc,x-34,feet-2,x+35,feet-2,BLACK);
}

U0 AdBush(CDC *dc,I64 x,I64 y,I64 color=GREEN)
{
  I64 i;
  AdOval(dc,x,y-6,17,10,BLACK);AdOval(dc,x-1,y-7,16,9,color);
  AdOval(dc,x-9,y-10,8,7,color);AdOval(dc,x+9,y-8,9,7,color);
  for (i=0;i<7;i++) AdRect(dc,x-12+i*7%25,y-14+i*5%13,3,1,LTGREEN);
}

U0 AdCabinet(CDC *dc,I64 x,I64 feet)
{
  I64 i;
  AdRect(dc,x-22,feet-67,44,67,BLACK);
  AdRect(dc,x-20,feet-65,40,63,DKGRAY);
  for (i=0;i<3;i++) {
    AdRect(dc,x-17,feet-61+i*20,34,18,LTGRAY);
    AdRect(dc,x-7,feet-56+i*20,14,4,BLACK);
    AdRect(dc,x-5,feet-55+i*20,10,2,WHITE);
    AdRect(dc,x-5,feet-49+i*20,10,2,BLACK);
  }
}

U0 AdDrums(CDC *dc,I64 x,I64 feet)
{
  I64 i;
  AdDesk(dc,x,feet,68);
  for (i=0;i<2;i++) {
    AdOval(dc,x-12+i*25,feet-48,12,17,BLACK);
    AdOval(dc,x-13+i*25,feet-49,10,15,LTGRAY);
    AdRect(dc,x-19+i*25,feet-59,12,22,WHITE);
    AdRect(dc,x-16+i*25,feet-54,6,1,BLACK);
    AdRect(dc,x-16+i*25,feet-50,6,1,BLACK);
    AdRect(dc,x-16+i*25,feet-46,6,1,BLACK);
  }
  AdLine(dc,x+24,feet-48,x+31,feet-48,DKGRAY);
  AdLine(dc,x+31,feet-48,x+31,feet-39,DKGRAY);
  AdRect(dc,x+28,feet-39,6,4,RED);
}

U0 AdPath(CDC *dc,I64 top_x,I64 top_y,I64 bottom_x,I64 color=LTGRAY)
{
  I64 y,x,w,i;
  for (y=top_y;y<200;y++) {
    x=top_x+(bottom_x-top_x)*(y-top_y)/(200-top_y);
    w=16+(y-top_y)/3;
    AdLine(dc,x-w,y,x+w,y,DKGRAY);
    AdLine(dc,x-w+1,y,x+w-1,y,color);
    if (y%11==0) AdLine(dc,x-w+1,y,x+w-1,y,DKGRAY);
    for (i=-1;i<=1;i++)
      if (y%11) AdRect(dc,x+i*19+y/11%2*8,y,1,1,DKGRAY);
  }
}

I64 ad_peak[24]={0,100,9,82,16,86,28,51,35,58,49,0,
      57,16,62,14,71,45,80,39,92,83,100,100};

U0 AdMountain(CDC *dc,I64 x,I64 y,I64 w,I64 h,I64 color)
{
  I64 pts[24],i;
  for (i=0;i<12;i++) {
    pts[i*2]=ad_peak[i*2]*w/100;pts[i*2+1]=ad_peak[i*2+1]*h/100;
  }
  AdShape(dc,x-w/2,y,1,pts,12,color);
  AdLine(dc,x-w/100,y,x-w/9,y+h*2/5,LTGRAY);
  AdLine(dc,x-w/9,y+h*2/5,x-w/6,y+h/3,LTGRAY);
}

U0 AdVisitor(CDC *dc,I64 x,I64 feet,I64 kind,I64 tick)
{//Fictional supporting characters have their own silhouettes and clothing.
  I64 shirt=BLUE,hair=BROWN,i;
  if (kind==0) {shirt=PURPLE;hair=DKGRAY;}
  if (kind==1) {shirt=RED;hair=YELLOW;}
  if (kind==3) {shirt=DKGRAY;hair=BLACK;}
  AdOval(dc,x,feet,8,2,BLACK);
  AdRect(dc,x-5,feet-15,4,14,BLACK);
  AdRect(dc,x+2,feet-15,4,14,BLACK);
  AdRect(dc,x-6,feet-2,6,3,BLACK);
  AdRect(dc,x+2,feet-2,7,3,BLACK);
  AdRect(dc,x-8,feet-27,16,14,BLACK);
  AdRect(dc,x-7,feet-26,14,12,shirt);
  AdRect(dc,x-10,feet-24,4,15,shirt);
  AdRect(dc,x+7,feet-24,4,15,shirt);
  AdRect(dc,x-10,feet-11,3,4,LTGRAY);
  AdRect(dc,x+8,feet-11,3,4,LTGRAY);
  AdRect(dc,x-5,feet-38,11,13,BLACK);
  AdRect(dc,x-4,feet-37,9,11,hair);
  AdRect(dc,x-3,feet-34,8,8,LTGRAY);
  AdRect(dc,x-2,feet-32,1,1,BLACK);
  AdRect(dc,x+2,feet-32,1,1,BLACK);
  AdRect(dc,x,feet-29,2,1,BROWN);
  AdRect(dc,x-1,feet-26,3,2,LTGRAY);
  if (kind==0) {
    AdOval(dc,x+5,feet-38,4,4,DKGRAY);
    AdLine(dc,x-4,feet-33,x+5,feet-33,BLACK);
    AdRect(dc,x-8,feet-17,18,5,BLUE);
    AdRect(dc,x-6,feet-16,14,2,WHITE);
  }
  if (kind==1) {
    AdRect(dc,x-6,feet-35,3,13,hair);
    AdRect(dc,x+5,feet-35,3,13,hair);
    AdRect(dc,x+2,feet-23,3,2,WHITE);
  }
  if (kind==2) {
    AdRect(dc,x-2,feet-24,2,10,LTBLUE);
    AdRect(dc,x-10,feet-19,12,9,WHITE);
    for (i=0;i<3;i++) AdRect(dc,x-8,feet-17+i*2,8,1,BLUE);
  }
  if (kind==3) {
    AdRect(dc,x-6,feet-39,12,5,BLUE);
    AdRect(dc,x-8,feet-35,15,2,BLUE);
    AdRect(dc,x+2,feet-22,4,4,LTGRAY);
    AdRect(dc,x-9,feet-12,2,2,WHITE);
  }
  if (tick%160>153) AdRect(dc,x-2,feet-32,5,1,LTGRAY);
}

U0 AdChest(CDC *dc,I64 x,I64 feet,I64 color=BROWN)
{
  AdRect(dc,x-23,feet-25,46,25,BLACK);
  AdRect(dc,x-21,feet-23,42,21,color);
  AdRect(dc,x-24,feet-28,48,6,BLACK);
  AdRect(dc,x-22,feet-26,44,3,color);
  AdLine(dc,x-18,feet-19,x+18,feet-19,LTGRAY);
  AdRect(dc,x-3,feet-19,6,7,BLACK);
  AdRect(dc,x-2,feet-18,4,4,YELLOW);
  AdRect(dc,x-19,feet-3,5,4,BLACK);
  AdRect(dc,x+14,feet-3,5,4,BLACK);
}

U0 AdNotice(CDC *dc,I64 x,I64 feet,U8 *title)
{
  I64 i;
  AdRect(dc,x-2,feet-47,4,47,BROWN);
  AdRect(dc,x-23,feet-60,46,38,BLACK);
  AdRect(dc,x-21,feet-58,42,34,BROWN);
  AdRect(dc,x-18,feet-55,36,28,WHITE);
  dc->color=BLUE;GrPrint(dc,x-16,feet-52,"%s",title);
  for (i=0;i<3;i++) AdRect(dc,x-14,feet-41+i*4,26-i*4,1,BLUE);
}

U0 AdEasel(CDC *dc,I64 x,I64 feet)
{
  I64 i;
  AdLine(dc,x,feet-65,x-20,feet,BROWN);
  AdLine(dc,x,feet-65,x+20,feet,BROWN);
  AdRect(dc,x-20,feet-59,40,42,BLACK);
  AdRect(dc,x-18,feet-57,36,38,WHITE);
  for (i=0;i<7;i++) {
    AdLine(dc,x-15+i*5,feet-54,x-15+i*5,feet-24,LTGRAY);
    AdLine(dc,x-15,feet-54+i*5,x+15,feet-54+i*5,LTGRAY);
  }
  AdRect(dc,x-2,feet-43,10,7,BLUE);
  AdRect(dc,x+5,feet-47,5,7,BLUE);
  AdRect(dc,x+10,feet-44,4,2,BROWN);
  AdLine(dc,x-2,feet-40,x-8,feet-46,BLUE);
  AdRect(dc,x-23,feet-17,46,3,BROWN);
}

U0 AdGate(CDC *dc,I64 x,I64 feet)
{
  I64 i;
  AdRect(dc,x-26,feet-53,7,53,LTGRAY);
  AdRect(dc,x+19,feet-53,7,53,LTGRAY);
  AdRect(dc,x-28,feet-58,11,5,WHITE);
  AdRect(dc,x+17,feet-58,11,5,WHITE);
  for (i=0;i<5;i++) AdRect(dc,x-17+i*8,feet-47,2,46,BLACK);
  AdLine(dc,x-17,feet-35,x+17,feet-35,BLACK);
  AdLine(dc,x-17,feet-12,x+17,feet-12,BLACK);
}

U0 AdFountain(CDC *dc,I64 x,I64 feet)
{
  AdOval(dc,x,feet-3,29,9,BLACK);AdOval(dc,x,feet-5,27,8,LTGRAY);
  AdOval(dc,x,feet-6,23,5,BLUE);AdOval(dc,x,feet-7,18,3,CYAN);
  AdRect(dc,x-3,feet-31,6,24,LTGRAY);
  AdOval(dc,x,feet-31,12,4,WHITE);
  AdLine(dc,x,feet-47,x,feet-35,LTCYAN);
  AdLine(dc,x,feet-47,x-9,feet-35,LTCYAN);
  AdLine(dc,x,feet-47,x+9,feet-35,LTCYAN);
}

U0 AdLyre(CDC *dc,I64 x,I64 feet)
{
  I64 i;
  AdRect(dc,x-14,feet-40,5,30,BROWN);
  AdRect(dc,x+9,feet-40,5,30,BROWN);
  AdLine(dc,x-11,feet-13,x-6,feet-6,YELLOW);
  AdLine(dc,x-6,feet-6,x+6,feet-6,YELLOW);
  AdLine(dc,x+6,feet-6,x+11,feet-13,YELLOW);
  AdRect(dc,x-15,feet-42,30,5,YELLOW);
  for (i=0;i<5;i++) AdLine(dc,x-8+i*4,feet-36,x-8+i*4,feet-11,WHITE);
  AdRect(dc,x-17,feet-3,34,3,BROWN);
}

U0 AdCamera(CDC *dc,I64 x,I64 feet)
{
  AdRect(dc,x-12,feet-61,25,17,BLACK);
  AdRect(dc,x-10,feet-59,19,13,DKGRAY);
  AdRect(dc,x-17,feet-57,6,9,BLACK);
  AdRect(dc,x-16,feet-56,2,7,LTGRAY);
  AdRect(dc,x+9,feet-57,2,2,RED);
  AdRect(dc,x-7,feet-65,13,4,BLACK);
  AdLine(dc,x,feet-44,x,feet-5,DKGRAY);
  AdLine(dc,x,feet-25,x-15,feet,BLACK);
  AdLine(dc,x,feet-25,x+15,feet,BLACK);
}

U0 AdMicrophone(CDC *dc,I64 x,I64 feet)
{
  AdRect(dc,x-3,feet-54,7,13,BLACK);
  AdRect(dc,x-2,feet-53,5,8,LTGRAY);
  AdLine(dc,x,feet-41,x,feet-2,BLACK);
  AdLine(dc,x,feet-6,x-11,feet,BLACK);
  AdLine(dc,x,feet-6,x+11,feet,BLACK);
  AdLine(dc,x+3,feet-43,x+8,feet-27,DKGRAY);
  AdLine(dc,x+8,feet-27,x+7,feet,DKGRAY);
}

U0 AdMill(CDC *dc,I64 x,I64 feet)
{
  AdRect(dc,x-25,feet-17,50,17,BLACK);
  AdRect(dc,x-23,feet-15,46,13,DKGRAY);
  AdRect(dc,x-22,feet-62,10,48,LTGRAY);
  AdRect(dc,x-22,feet-63,40,8,BLACK);
  AdRect(dc,x-20,feet-61,36,5,LTGRAY);
  AdRect(dc,x+7,feet-55,9,16,DKGRAY);
  AdRect(dc,x+10,feet-39,3,10,WHITE);
  AdRect(dc,x-13,feet-23,33,6,LTGRAY);
  AdRect(dc,x-5,feet-29,17,6,BROWN);
  AdLine(dc,x-13,feet-22,x+18,feet-22,BLACK);
  dc->color=BLACK;GrCircle(dc,x+27,feet-20,5);
  AdLine(dc,x+18,feet-20,x+30,feet-20,BLACK);
}

U0 AdSceneDraw(CDC *dc,I64 room,I64 tick,I64 work=0)
{
  I64 i,j;
  switch (room) {
    case 0:
      AdFloor(dc,CYAN,BROWN);
      AdWindow(dc,212,25,65,56);
      AdShelf(dc,55,143,46);AdMicro(dc,160,143);
      AdBed(dc,273,116);AdChest(dc,255,143);AdCurtain(dc,212,25,65,56,BLUE);
      AdRug(dc,103,153,112,30,RED);
      AdChair(dc,187,165,BLUE);
      AdObjectDraw(dc,AD_LAMP,186,111,tick);
      AdObjectDraw(dc,AD_BOOK,109,146,tick);
      AdRect(dc,96,29,47,32,BLACK);AdRect(dc,98,31,43,28,BLUE);
      AdRect(dc,119,36,2,17,WHITE);AdLine(dc,107,44,132,44,WHITE);
      break;
    case 1:
      AdSky(dc,CYAN,GREEN);AdHouse(dc,75,125,103,LTGRAY);
      AdHouse(dc,243,111,76,BROWN);AdFence(dc,0,143,35);
      AdFence(dc,108,143,48);AdFence(dc,197,143,123);
      AdRect(dc,0,161,320,31,DKGRAY);
      AdLine(dc,0,159,319,159,LTGRAY);AdLine(dc,0,192,319,192,LTGRAY);
      for (i=0;i<8;i++) AdRect(dc,i*45,175,22,2,YELLOW);
      AdRect(dc,151,120,12,29,BROWN);AdRect(dc,146,113,24,12,BLACK);
      AdRect(dc,147,114,22,10,BLUE);AdRect(dc,168,110,1,12,RED);
      AdNotice(dc,255,143,"BUS");
      AdTree(dc,309,156,2);AdGrass(dc,178,146,LTGREEN);
      AdBush(dc,31,151);AdBush(dc,204,129);
      AdRock(dc,184,153,11,7);AdChest(dc,65,151,BLUE);
      break;
    case 2:
      AdFloor(dc,LTGRAY,BROWN);
      AdRect(dc,75,22,170,47,BLACK);AdRect(dc,77,24,166,43,GREEN);
      AdLine(dc,91,36,139,36,WHITE);AdLine(dc,91,43,163,43,WHITE);
      AdLine(dc,91,50,147,50,WHITE);AdLine(dc,190,31,190,60,WHITE);
      AdRect(dc,199,33,30,20,BLACK);AdRect(dc,202,36,24,14,LTGRAY);
      AdMicro(dc,65,143,TRUE);AdMicro(dc,160,143,TRUE);
      AdMicro(dc,255,143,TRUE);
      AdChair(dc,86,164,RED);AdChair(dc,182,164,RED);
      AdObjectDraw(dc,AD_PAPER,241,111,tick);
      AdRect(dc,276,23,15,18,BLACK);AdRect(dc,277,24,13,16,WHITE);
      AdLine(dc,283,27,283,32,BLACK);AdLine(dc,283,32,288,32,BLACK);
      break;
    case 3:
      AdFloor(dc,LTGRAY,BROWN);
      for (i=0;i<5;i++) AdShelf(dc,30+i*63,112,52);
      AdVisitor(dc,65,124,0,tick);
      AdDesk(dc,65,143,56);AdDesk(dc,160,143,56);
      AdObjectDraw(dc,AD_LAMP,68,111,tick);
      AdObjectDraw(dc,AD_BOOK,151,111,tick);
      AdChest(dc,255,143);
      AdRect(dc,241,123,28,5,BLACK);
      AdRug(dc,97,152,124,34,BLUE);AdChair(dc,185,164,RED);
      AdRect(dc,9,24,64,6,BROWN);
      AdObjectDraw(dc,AD_BOOK,50,31,tick);
      break;
    case 4:
      AdSky(dc,CYAN,GREEN);
      AdBrick(dc,30,38,260,79,BROWN);
      AdRect(dc,25,33,270,5,LTGRAY);
      for (i=0;i<6;i++) AdWindow(dc,42+i*42,51,23,30);
      AdDoor(dc,160,127,BLACK);
      AdRect(dc,123,95,74,5,LTGRAY);AdColumn(dc,126,132,37);
      AdColumn(dc,194,132,37);
      AdPath(dc,160,132,182);
      AdNotice(dc,65,143,"LAB");AdGate(dc,255,143);
      AdTree(dc,0,163,2);AdTree(dc,318,148,1);
      AdBush(dc,246,151);AdBush(dc,98,122);
      AdRock(dc,225,174,14,8);
      AdVisitor(dc,160,151,2,tick);
      break;
    case 5:
      AdFloor(dc,LTGRAY,DKGRAY);
      AdWindow(dc,120,28,80,43);
      AdBench(dc,65,143);AdComputer(dc,160,143);AdBench(dc,255,143);
      AdRect(dc,143,87,34,25,BLACK);AdRect(dc,145,89,30,21,LTGRAY);
      for (i=0;i<3;i++) {
	AdRect(dc,149+i*9,94,4,11,BLACK);
	AdRect(dc,149+i*9,97,4,3,RED);
      }
      if (!Bt(&work,2)) {
	AdRect(dc,232,93,19,13,BLACK);
	AdLine(dc,233,101,249,101,LTGREEN);
      } else AdRect(dc,171,91,2,2,LTGREEN);
      AdChair(dc,184,165,BLUE);
      AdRect(dc,224,25,62,6,BLACK);AdRect(dc,226,27,58,2,LTGRAY);
      for (i=0;i<5;i++) AdRect(dc,229+i*11,16,6,10,RED);
      AdRect(dc,17,27,68,39,BLUE);AdRect(dc,20,30,62,33,WHITE);
      AdLine(dc,28,46,73,46,BLUE);AdRect(dc,45,39,12,13,BLUE);
      AdLine(dc,50,32,50,60,BLUE);
      break;
    case 6:
      AdFloor(dc,BROWN,DKGRAY);
      AdRect(dc,13,30,94,58,BLACK);AdRect(dc,15,32,90,54,LTGRAY);
      for (i=0;i<4;i++) {
	AdLine(dc,29+i*20,39,29+i*20,70,DKGRAY);
	AdRect(dc,26+i*20,65,6,13,RED);
      }
      AdDesk(dc,65,143,75);AdDrums(dc,160,143);
      AdRect(dc,143,84,33,27,BLACK);AdRect(dc,145,86,29,23,BLUE);
      AdRect(dc,148,89,23,15,WHITE);AdRect(dc,149,96,21,2,BLACK);
      AdChest(dc,255,143,DKGRAY);AdPlant(dc,295,142);
      AdRect(dc,26,147,24,24,BLACK);AdRect(dc,28,149,20,20,BROWN);
      AdLine(dc,29,150,46,167,BLACK);AdLine(dc,46,150,29,167,BLACK);
      break;
    case 7:
      AdFloor(dc,WHITE,DKGRAY);
      AdRect(dc,96,31,128,30,BLACK);AdRect(dc,98,33,124,26,BLUE);
      dc->color=WHITE;GrPrint(dc,102,42,"TICKETMASTER");
      AdVisitor(dc,65,124,1,tick);
      AdDesk(dc,65,143,74);AdPrinter(dc,160,143);
      AdRect(dc,25,116,80,25,BLACK);AdRect(dc,27,118,76,21,BROWN);
      AdRect(dc,31,122,68,1,LTGRAY);AdRect(dc,31,135,68,1,BLACK);
      AdRect(dc,23,111,84,5,LTGRAY);AdRug(dc,124,151,76,33,RED);
      AdNotice(dc,255,143,"PLAN");AdPlant(dc,291,143);
      break;
    case 8:
      AdFloor(dc,CYAN,DKGRAY);
      AdCabinet(dc,65,143);AdDrums(dc,160,143);AdNotice(dc,255,143,"3:1");
      AdRect(dc,20,32,72,26,BLACK);AdRect(dc,23,35,66,20,WHITE);
      for (i=0;i<3;i++) AdRect(dc,31,40+i*5,44-i*8,1,BLUE);
      AdObjectDraw(dc,AD_PAPER,166,104,tick);
      AdRect(dc,124,25,74,39,BLACK);AdRect(dc,126,27,70,35,WHITE);
      for (i=0;i<4;i++) AdLine(dc,135,36+i*6,181-i*5,36+i*6,BLUE);
      AdObjectDraw(dc,AD_TOOL,275,111,tick);
      break;
    case 9:
      AdFloor(dc,DKGRAY,BROWN);
      AdDoor(dc,65,143,RED);AdDoor(dc,255,143,BLUE);
      AdRect(dc,117,20,86,123,BLACK);
      AdRect(dc,119,22,12,121,RED);AdRect(dc,189,22,12,121,RED);
      for (i=0;i<5;i++) AdLine(dc,121+i*2,25,121+i*2,139,LTRED);
      for (i=0;i<5;i++) AdLine(dc,191+i*2,25,191+i*2,139,BROWN);
      AdRect(dc,130,138,60,5,LTGRAY);AdRect(dc,138,134,44,4,DKGRAY);
      AdRect(dc,144,102,9,31,DKGRAY);AdRect(dc,169,102,9,31,DKGRAY);
      AdLine(dc,161,93,161,133,LTGRAY);AdRect(dc,158,91,7,3,LTGRAY);
      AdRect(dc,13,30,75,34,BLACK);AdRect(dc,16,33,69,28,LTGRAY);
      for (i=0;i<6;i++) {
	AdRect(dc,22+i*10,40,4,4,RED);AdRect(dc,22+i*10,51,4,4,GREEN);
      }
      AdChest(dc,160,143,DKGRAY);
      AdVisitor(dc,65,151,3,tick);
      break;
    case 10:
      AdFloor(dc,LTGRAY,BROWN);AdMill(dc,65,143);
      AdDesk(dc,160,143,65);AdWindow(dc,225,30,65,48);
      AdRect(dc,124,65,72,44,BLACK);AdRect(dc,126,67,68,40,BLUE);
      AdLine(dc,133,97,185,97,WHITE);
      for (i=0;i<4;i++) {
	AdLine(dc,133+i*13,97,139+i*13,79,LTCYAN);
	AdLine(dc,139+i*13,79,146+i*13,97,LTCYAN);
      }
      AdComputer(dc,255,143,TRUE);AdChair(dc,85,164,BLUE);
      AdObjectDraw(dc,AD_PAPER,164,113,tick);
      AdRect(dc,228,87,58,7,BROWN);
      for (i=0;i<4;i++) AdRect(dc,232+i*13,77,8,10,WHITE);
      break;
    case 11:
      AdSky(dc,BLUE,BROWN);
      AdMountain(dc,26,27,121,83,RED);AdMountain(dc,269,20,168,90,RED);
      AdMountain(dc,15,55,107,72,BROWN);AdMountain(dc,306,40,128,88,BROWN);
      AdRect(dc,112,106,97,94,BLACK);AdRect(dc,145,120,31,80,CYAN);
      for (i=0;i<8;i++) AdLine(dc,149,125+i*10,169,123+i*10,LTCYAN);
      AdRect(dc,91,137,138,5,LTGRAY);
      AdLine(dc,92,137,226,137,WHITE);
      AdLine(dc,93,107,223,107,LTGRAY);
      for (i=0;i<6;i++) AdLine(dc,93+i*26,107,93+i*26,137,LTGRAY);
      for (i=0;i<5;i++)
	if (i!=2 || Bt(&work,7))
	  AdLine(dc,93+i*26,136,119+i*26,107,YELLOW);
      AdRect(dc,91,155,138,31,BLACK);AdRect(dc,91,157,138,26,BROWN);
      for (i=0;i<13;i++) AdLine(dc,94+i*11,157,94+i*11,182,BLACK);
      AdLine(dc,90,155,229,155,LTGRAY);AdLine(dc,90,183,229,183,LTGRAY);
      AdRock(dc,65,143,27,15);AdRock(dc,255,143,30,17);
      AdGrass(dc,40,162,LTGRAY);AdGrass(dc,281,174,LTGRAY);
      AdRock(dc,17,131,35,32);AdRock(dc,288,134,41,26);
      break;
    case 12:
      AdFloor(dc,LTGRAY,BROWN);AdComputer(dc,65,143,TRUE);
      AdChest(dc,160,143);AdWindow(dc,224,25,65,52,TRUE);
      AdDesk(dc,255,143,46);AdObjectDraw(dc,AD_BOOK,255,110,tick);
      AdObjectDraw(dc,AD_CUP,185,111,tick);
      AdCurtain(dc,224,25,65,52,RED);AdRug(dc,113,153,91,31,BLUE);
      AdObjectDraw(dc,AD_DISK,140,107,tick);
      for (i=0;i<4;i++) {
	AdRect(dc,205+i%2*2,134-i*4,19,3,WHITE);
	AdRect(dc,205+i%2*2,133-i*4,19,1,BLUE);
      }
      AdObjectDraw(dc,AD_BOOK,188,110,tick);
      AdRect(dc,20,27,66,26,BLACK);AdRect(dc,22,29,62,22,BLUE);
      AdLine(dc,30,39,76,39,WHITE);AdRect(dc,30,44,30,1,WHITE);
      break;
    case 13:
      AdFloor(dc,BLUE,DKGRAY);AdShelf(dc,65,143,58);
      AdDesk(dc,160,143,66);AdShelf(dc,255,143,58);
      for (i=0;i<4;i++) AdObjectDraw(dc,AD_DISK,139+i*15,111,tick);
      AdRect(dc,135,29,50,30,BLACK);AdRect(dc,137,31,46,26,LTGRAY);
      AdRect(dc,151,34,17,20,BLUE);AdRect(dc,156,37,7,5,WHITE);
      AdRect(dc,22,151,44,28,BLACK);AdRect(dc,24,153,40,24,BROWN);
      AdRect(dc,29,157,29,8,WHITE);AdRect(dc,31,159,25,1,BLACK);
      AdRect(dc,258,150,39,30,BLACK);AdRect(dc,260,152,35,26,BROWN);
      AdLine(dc,277,152,277,177,LTGRAY);
      break;
    case 14:
      AdSky(dc,CYAN,GREEN);
      AdBrick(dc,46,47,228,76,LTGRAY);
      AdRoof(dc,160,9,250,41,BLACK);AdRoof(dc,160,12,235,34,WHITE);
      AdRect(dc,141,72,38,53,BLACK);AdRoof(dc,160,57,38,16,BLACK);
      for (i=0;i<4;i++) AdColumn(dc,73+i*58,128,75);
      AdRect(dc,121,128,78,4,WHITE);AdRect(dc,113,132,94,4,LTGRAY);
      AdRect(dc,103,136,114,5,WHITE);AdRect(dc,132,141,56,59,LTGRAY);
      AdPath(dc,160,141,141);AdEasel(dc,65,143);AdGate(dc,255,143);
      AdFountain(dc,160,145);
      AdTree(dc,0,170,2);AdTree(dc,320,171,2);
      AdBush(dc,88,152);AdBush(dc,230,150);
      break;
    case 15:
      AdFloor(dc,BLUE,LTGRAY);
      AdRect(dc,141,22,38,89,BLACK);AdRoof(dc,160,7,38,16,BLACK);
      AdRect(dc,155,41,10,58,LTCYAN);AdRect(dc,145,59,30,8,LTCYAN);
      AdColumn(dc,29,128,102);AdColumn(dc,291,128,102);
      AdColumn(dc,93,128,102);AdColumn(dc,227,128,102);
      AdComputer(dc,65,143,TRUE);AdDesk(dc,160,143,46);
      AdDesk(dc,255,143,46);
      AdObjectDraw(dc,AD_BOOK,160,108,tick);
      AdObjectDraw(dc,AD_LAMP,255,110,tick);
      AdRect(dc,132,144,56,56,BLUE);
      AdLine(dc,135,144,135,199,YELLOW);AdLine(dc,184,144,184,199,YELLOW);
      break;
    case 16:
      AdSky(dc,CYAN,GREEN);AdTree(dc,-4,153,2);AdTree(dc,325,156,2);
      AdFence(dc,47,108,225);
      AdRect(dc,148,111,24,32,LTGRAY);AdRect(dc,143,140,34,4,WHITE);
      AdRect(dc,137,94,46,21,BLACK);AdRect(dc,139,96,42,17,BLUE);
      AdRect(dc,144,101,28,2,WHITE);AdRect(dc,144,106,17,2,WHITE);
      AdDesk(dc,65,143,36);AdLyre(dc,65,111);
      AdDesk(dc,255,143,36);AdOval(dc,255,105,18,6,BROWN);
      for (i=0;i<8;i++) AdLine(dc,239+i*4,102,246+i*3,110,YELLOW);
      AdObjectDraw(dc,AD_BIRD,254,103,tick);
      for (i=0;i<8;i++) AdObjectDraw(dc,AD_FLOWER,31+i*37,167+i%2*12,tick);
      break;
    case 17:
      AdFloor(dc,CYAN,BROWN);AdCamera(dc,65,143);
      AdComputer(dc,160,143,TRUE);AdChair(dc,190,143,BLUE);
      AdMicrophone(dc,255,143);
      AdWindow(dc,218,20,68,48);AdCurtain(dc,218,20,68,48,RED);
      AdRug(dc,119,153,86,30,BLUE);
      AdObjectDraw(dc,AD_CUP,176,111,tick);
      AdObjectDraw(dc,AD_BOOK,129,144,tick);
      AdObjectDraw(dc,AD_PAPER,140,147,tick);
      AdObjectDraw(dc,AD_DISK,149,111,tick);
      AdRect(dc,295,89,12,54,BLACK);AdRect(dc,297,91,8,50,DKGRAY);
      AdLine(dc,293,145,303,96,BLACK);
      AdRect(dc,26,27,76,27,BLACK);AdRect(dc,28,29,72,23,BLUE);
      for (i=0;i<5;i++) AdRect(dc,35+i*12,34,7,12,LTCYAN);
      break;
    case 18:
      AdSky(dc,LTGRAY,GREEN);
      AdMountain(dc,103,12,180,93,DKGRAY);AdMountain(dc,249,24,156,81,DKGRAY);
      AdMountain(dc,102,13,43,25,WHITE);AdMountain(dc,249,25,31,18,WHITE);
      AdRect(dc,0,112,320,17,GREEN);
      AdRect(dc,0,156,320,35,DKGRAY);AdLine(dc,0,154,319,154,WHITE);
      for (i=0;i<9;i++) AdRect(dc,i*41,172,23,2,YELLOW);
      for (i=0;i<5;i++) AdTree(dc,17+i*69,127+i%2*10,1,TRUE);
      AdTree(dc,-5,159,2,TRUE);AdTree(dc,324,158,2,TRUE);
      AdRect(dc,54,115,3,30,BROWN);AdRect(dc,51,105,30,14,BLACK);
      AdRect(dc,53,107,26,10,GREEN);AdLine(dc,57,112,75,112,WHITE);
      AdDesk(dc,160,143,54);AdChest(dc,255,143);
      break;
    case 19:
      AdFloor(dc,BLUE,BROWN);AdChest(dc,65,143);
      AdShelf(dc,45,102,50);
      AdComputer(dc,160,143,TRUE);AdWindow(dc,225,25,65,51,TRUE);
      AdChair(dc,255,143,BLUE);AdObjectDraw(dc,AD_LAMP,185,111,tick);
      AdCurtain(dc,225,25,65,51,BLUE);AdRug(dc,110,153,97,32,RED);
      AdObjectDraw(dc,AD_DISK,135,108,tick);
      AdObjectDraw(dc,AD_FLOWER,244,115,tick);
      AdRect(dc,20,27,67,26,WHITE);AdRect(dc,22,29,63,22,BLACK);
      AdLine(dc,28,36,78,36,LTGRAY);AdLine(dc,28,43,60,43,LTGRAY);
      break;
  }
  if (room==1 || room==4 || room==14 || room==16 || room==18)
    for (i=0;i<13;i++) {
      j=(i*79+room*13)%320;
      if (j<111 || j>210) AdGrass(dc,j,146+i*7%48,LTGREEN);
    }
}

I64 AdWalkTop(I64 room)
{
  switch (room) {
    case 1:return 128;
    case 4:return 121;
    case 11:return 131;
    case 14:return 139;
    case 16:return 112;
    case 18:return 130;
  }
  return 140;
}

Bool AdWalkable(I64 room,I64 x,I64 y)
{//Foot positions, not heads: a person can stand behind a tall tree.
  if (!(8<=x<=311) || !(AdWalkTop(room)<=y<=190)) return FALSE;
  switch (room) {
    case 1:
      if (139<=y<=146 && (x<35 || 108<=x<=156 || x>=197)) return FALSE;
      if (295<=x && 145<=y<=158) return FALSE;
      if (40<=x<=90 && 146<=y<=153) return FALSE;
      break;
    case 4:
      if (x<19 && 142<=y<=165) return FALSE;
      if (x>305 && 135<=y<=150) return FALSE;
      if (42<=x<=88 && 139<=y<=145) return FALSE;
      if (152<=x<=168 && 147<=y<=153) return FALSE;
      if (229<=x<=281 && 140<=y<=146) return FALSE;
      break;
    case 11:
      if (112<=x<=208 && y>=142 && !(155<=y<=184)) return FALSE;
      if (x<35 && 131<=y<=140) return FALSE;
      if (x>266 && 131<=y<=140) return FALSE;
      if (51<=x<=79 && 139<=y<=146) return FALSE;
      if (240<=x<=270 && 139<=y<=146) return FALSE;
      break;
    case 14:
      if (x<19 && y<173 || x>301 && y<174) return FALSE;
      if ((x-160)*(x-160)*100+(y-141)*(y-141)*900<90000) return FALSE;
      if (44<=x<=86 && y<146) return FALSE;
      if (229<=x<=281 && y<147) return FALSE;
      break;
    case 16:
      if (x<15 && y<157 || x>305 && y<160) return FALSE;
      if (48<=x<=82 && 138<=y<=145) return FALSE;
      if (143<=x<=177 && 139<=y<=146) return FALSE;
      if (238<=x<=272 && 138<=y<=145) return FALSE;
      break;
    case 18:
      if (x<18 && y<162 || x>301 && y<161) return FALSE;
      if (133<=x<=187 && 139<=y<=146) return FALSE;
      if (230<=x<=280 && 139<=y<=146) return FALSE;
      break;
  }
  return TRUE;
}

U0 AdTreeFront(CDC *dc,I64 x,I64 feet,I64 size,Bool pine,
      I64 player_x,I64 player_y)
{
  if (player_y<feet && AbsI64(player_x-x)<38*size+12)
    AdTree(dc,x,feet,size,pine);
}

U0 AdForegroundDraw(CDC *dc,I64 room,I64 tick,
      I64 player_x=-1,I64 player_y=-1)
{
  I64 i;
  if (player_y>=0) {
    switch (room) {
      case 1:
	AdTreeFront(dc,309,156,2,FALSE,player_x,player_y);
	if (player_y<151 && AbsI64(player_x-65)<36)
	  AdChest(dc,65,151,BLUE);
	break;
      case 4:
	AdTreeFront(dc,0,163,2,FALSE,player_x,player_y);
	AdTreeFront(dc,318,148,1,FALSE,player_x,player_y);
	if (player_y<151 && AbsI64(player_x-160)<24)
	  AdVisitor(dc,160,151,2,tick);
	break;
      case 14:
	AdTreeFront(dc,0,170,2,FALSE,player_x,player_y);
	AdTreeFront(dc,320,171,2,FALSE,player_x,player_y);
	if (player_y<145 && AbsI64(player_x-160)<42)
	  AdFountain(dc,160,145);
	break;
      case 16:
	AdTreeFront(dc,-4,153,2,FALSE,player_x,player_y);
	AdTreeFront(dc,325,156,2,FALSE,player_x,player_y);
	break;
      case 18:
	for (i=0;i<5;i++)
	  AdTreeFront(dc,17+i*69,127+i%2*10,1,TRUE,player_x,player_y);
	AdTreeFront(dc,-5,159,2,TRUE,player_x,player_y);
	AdTreeFront(dc,324,158,2,TRUE,player_x,player_y);
	break;
    }
  }
  if (room==1 || room==4 || room==14 || room==16 || room==18) {
    for (i=0;i<4;i++) {
      AdGrass(dc,3+i*9,197-i%2*4,GREEN);
      AdGrass(dc,290+i*9,197-i%2*3,GREEN);
    }
  }
  if (room==4 || room==14 || room==16) {
    AdBush(dc,-3,207);AdBush(dc,324,207);
  }
  if (room==16) AdObjectDraw(dc,AD_BIRD,29+tick/80%3,188,tick);
  if (room==0 || room==12 || room==19) AdPlant(dc,7,199);
  if (room==3 || room==13) AdShelf(dc,326,204,42);
  if (room==11) {
    AdRock(dc,14,199,28,16);AdRock(dc,305,199,30,19);
  }
}
