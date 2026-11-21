Cd(__DIR__);;
#include "AdDraw"
#include "AdWorld"

CDC *scene,*frame;
I64 pending_verb,border;
I64 posts[4]={5,12,18,22},gaps[4]={3,8,3,6};
U8 *puzzle_titles[5]={"CONTROLLER / SIGNAL PATH",
      "PRINTER / PROOF ALIGNMENT","MILL / HOME OFFSETS",
      "ARCHIVE / FOUR LABELS","LYRE / FOUR NOTES"};
U8 *os_names[4]={"LoseThos","TempleOS","J OS","SparrowOS"};
U8 *note_names[7]={"C","D","E","F","G","A","B"};

U0 Text(CDC *dc,I64 x,I64 y,I64 color,U8 *st)
{
  dc->color=color;GrPrint(dc,x,y,"%s",st);
}

U0 Box(CDC *dc,I64 x,I64 y,I64 w,I64 h,I64 color)
{
  dc->color=color;GrRect(dc,x,y,w,h);
}

U0 Paragraph(CDC *dc,I64 x,I64 y,U8 *st,I64 width=64)
{
  U8 buf[80];I64 n,k;
  while (*st) {
    n=MinI64(StrLen(st),width);k=n;
    if (st[n]) {
      while (k && st[k]!=' ') k--;
      if (k) n=k;
    }
    MemCpy(buf,st,n);buf[n]=0;
    Text(dc,x,y,WHITE,buf);y+=12;st+=n;
    while (*st==' ') st++;
  }
}

I64 Bits(I64 val)
{
  I64 n=0;
  while (val) {n+=val&1;val>>=1;}
  return n;
}

U0 Panel(CDC *dc,U8 *title)
{
  Box(dc,24,48,592,344,WHITE);Box(dc,28,52,584,336,BLUE);
  Text(dc,44,68,YELLOW,title);
  if (mode==AD_TITLE) Text(dc,44,368,LTCYAN,"Esc: quit");
  else Text(dc,44,368,LTCYAN,"Esc: return   F5: save bookmark");
}

U0 PuzzleDraw(CDC *dc)
{
  I64 i,n=KnobCount,x,v=0;U8 st[80],*name;
  Panel(dc,puzzle_titles[puzzle]);
  switch (puzzle) {
    case 0:
      Paragraph(dc,44,98,
	"Trace the diagram: ON, OFF, ON. Close the circuit before "
	"testing the motor.");break;
    case 1:
      Paragraph(dc,44,98,
	"The approved proof says ROW 3, SEAT 1. The row wheel "
	"advances both counters. The seat wheel advances only the seat.");
	break;
    case 2:
      Paragraph(dc,44,98,
	"The drawing reads X=2, Y=1, Z=3. Set each home offset before "
	"cutting the brace.");break;
    case 3:
      Paragraph(dc,44,98,
	"Arrange the names from earliest to latest. The envelopes "
	"carry dates: J OS, LoseThos, SparrowOS, TempleOS.");break;
    case 4:
      Paragraph(dc,44,98,
	"The engraving reads C, E, G, C. Tune each note and play the "
	"phrase.");break;
  }
  for (i=0;i<n;i++) {
    x=64+i*136;Box(dc,x-4,182,128,98,BLACK);
    if (i==knob) Box(dc,x-4,182,128,4,YELLOW);
    switch (puzzle) {
      case 0:
	v=journey.circuit[i];name="OFF";if (v) name="ON";
	StrPrint(st,"Switch %d",i+1);break;
      case 1:
	v=journey.ticket[i];name="ROW";if (i) name="SEAT";
	StrCpy(st,name);break;
      case 2:
	v=journey.axis[i];StrPrint(st,"%c AXIS",'X'+i);break;
      case 3:
	v=journey.order[i];StrPrint(st,"%d",i+1);break;
      case 4:
	v=journey.notes[i];StrPrint(st,"Note %d",i+1);break;
    }
    Text(dc,x+8,198,WHITE,st);
    if (!puzzle) Text(dc,x+8,236,LTCYAN,name);
    else if (puzzle==3) Text(dc,x+8,236,LTCYAN,os_names[v]);
    else if (puzzle==4) Text(dc,x+8,236,LTCYAN,note_names[v]);
    else {StrPrint(st,"%d",v);Text(dc,x+8,236,LTCYAN,st);}
  }
  Text(dc,44,308,WHITE,"Left/Right: select   Up/Down or Space: adjust");
  Text(dc,44,328,WHITE,"Enter: test");
}

U0 FlightDraw(CDC *dc)
{
  I64 i,x;
  Panel(dc,"THE RECORDING / A SPARROW DEMONSTRATION");
  Paragraph(dc,44,98,
	"Each key advances one beat. W flaps upward; S drops; Space "
	"glides. Pass through the four gaps. R resets the "
	"demonstration.");
  Box(dc,48,150,540,160,CYAN);
  for (i=0;i<4;i++) {
    x=60+posts[i]*20;
    Box(dc,x,150,8,gaps[i]*12-10,GREEN);
    Box(dc,x,169+gaps[i]*12,8,141-gaps[i]*12,GREEN);
  }
  AdObjectDraw(dc,AD_BIRD,60+flight_x*20,160+flight_y*12,tick);
  Text(dc,44,332,WHITE,
	"The demonstration is imagined; Terry wrote flight games.");
}

U0 OverlayDraw(CDC *dc)
{
  I64 i,x,y,n=0;U8 st[80];Room *tmpr;
  switch (mode) {
    case AD_TITLE:
      Panel(dc,"A F T E R   D A V I S");
      Paragraph(dc,44,104,
	"A working life in twenty rooms. Walk, examine, borrow, "
	"repair, and leave something another person can open.");
      Text(dc,44,168,YELLOW,"Terry A. Davis, 1969-2018");
      Paragraph(dc,44,204,
	"The places, conversations and puzzles are imagined. The "
	"notebook separates these scenes from the historical record.");
      Text(dc,44,276,WHITE,"Enter: begin     R: resume bookmark");
      Text(dc,44,304,LTCYAN,"Arrows: walk   Type commands   F1: help");
      break;
    case AD_PUZZLE:PuzzleDraw(dc);break;
    case AD_FLIGHT:FlightDraw(dc);break;
    case AD_BAG:
      Panel(dc,"BAG / SELECT AN ITEM");
      for (i=0;i<AD_ITEMS;i++)
	if (Has(i)) {
	  x=44+n%3*184;y=100+n/3*30;
	  if (i==selected_item) Box(dc,x-2,y-2,180,26,BLACK);
	  AdObjectDraw(dc,item_sprites[i],x+12,y+18,tick);
	  Text(dc,x+28,y+5,WHITE,item_names[i]);n++;
	}
      if (!n) Text(dc,44,108,WHITE,
	"Your bag is empty. Examine the room and collect supplies.");
      Text(dc,44,344,WHITE,"Left/Right: select    Enter: inspect");break;
    case AD_JOURNAL:
      Panel(dc,"NOTEBOOK / HISTORY AND INVENTION");tmpr=&rooms[page];
      Text(dc,44,100,YELLOW,tmpr->name);Text(dc,44,120,LTCYAN,tmpr->year);
      for (i=0;i<3;i++) Paragraph(dc,44,152+i*48,tmpr->history[i]);
      Text(dc,44,320,LTGRAY,
	"Room layouts, dialogue and puzzles are fictional.");
      Text(dc,44,340,WHITE,"Left/Right: turn pages");break;
    case AD_MAP:
      Panel(dc,"MAP / ROOMS YOU HAVE VISITED");
      for (i=0;i<AD_ROOMS;i++) {
	x=44+i/10*280;y=98+i%10*23;
	if (Bt(&journey.visited,i)) {
	  StrPrint(st,"%2d %s",i+1,rooms[i].name);
	  if (i==journey.room) Text(dc,x,y,YELLOW,st);
	  else Text(dc,x,y,WHITE,st);
	} else Text(dc,x,y,DKGRAY,"? Unvisited");
      }
      tmpr=&rooms[journey.room];
      StrPrint(st,"Exits: W:%d E:%d N:%d S:%d",tmpr->west+1,
	    tmpr->east+1,tmpr->north+1,tmpr->south+1);
      Text(dc,44,342,LTCYAN,st);break;
    case AD_HELP:
      Panel(dc,"HOW TO PLAY");
      Paragraph(dc,44,100,
	"Use the arrows or click the ground to walk. Click a person "
	"or object to approach and use it. Right-click to examine. "
	"Space uses the nearest object.");
      Paragraph(dc,44,164,
	"Type a command and press Enter: LOOK COMPUTER, TAKE "
	"CASSETTE, TALK LIBRARIAN, USE PRINTER. NORTH, SOUTH, EAST "
	"and WEST take an exit.");
      Paragraph(dc,44,228,
	"Your bag is shared across the whole journey. Supplies stay "
	"with you. You can revisit earlier rooms; there are no timed "
	"deaths or unwinnable inventory traps.");
      Text(dc,44,300,WHITE,"Tab: bag  F2: historical notebook  F3: map");
      Text(dc,44,320,WHITE,"F5: save  F9: restore  Esc: close panel or quit");
      Text(dc,44,340,LTCYAN,
	"Small discoveries appear in the record as marginal notes.");
      break;
    case AD_END:
      Panel(dc,"AFTER DAVIS / THE SOURCE REMAINS");
      if (!page) {
	Paragraph(dc,44,108,
	"Terry Davis built the compiler, kernel, editor, graphics and "
	"games of TempleOS. The files remain available to read and "
	"change.");
	Paragraph(dc,44,180,
	"On August 11, 2018, he died after being struck by a train in "
	"The Dalles, Oregon. He was 48. The game does not invent an "
	"explanation for his death.");
      } else {
	Paragraph(dc,44,108,
	"The adventure ends here. Terry's work does not. Open the "
	"source, follow a drawing command, change a game, or make "
	"something of your own.");
	StrPrint(st,"Work completed: %d / 18    Marginal notes: %d / 6",
	      Bits(journey.done),Bits(journey.secrets));
	Text(dc,44,212,YELLOW,st);
	if (journey.secrets==63)
	  Paragraph(dc,44,256,
	"The last scrap has the same number as the library card: "
	"53280. The old Commodore still responds to it.");
      }
      Text(dc,44,340,WHITE,
	"Enter: next page   Esc: return to the preserved desk");
      break;
  }
}

U0 Paint()
{
  I64 i,j,age=0,step=0;U8 *src,*dst;U16 *out;
  if (walk_x || walk_y) step=tick/3;
  if (journey.room>=4) age=1;
  if (journey.room>=12) age=2;
  AdSceneDraw(scene,journey.room,tick,journey.done);
  if (!journey.room && Done(0)) {
    scene->color=border;GrRect(scene,146,92,28,2);
  }
  if (journey.y<151)
    AdPersonDraw(scene,journey.x,journey.y,journey.face,step,age);
  for (i=0;i<object_count;i++)
    if (Visible(i) && objects[i].sprite>=0)
      AdObjectDraw(scene,objects[i].sprite,objects[i].x,
	    objects[i].y,tick);
  if (journey.y>=151)
    AdPersonDraw(scene,journey.x,journey.y,journey.face,step,age);
  AdForegroundDraw(scene,journey.room,tick,journey.x,journey.y);
  if (mode==AD_PLAY) {
    if (rooms[journey.room].west>=0) Text(scene,1,168,YELLOW,"<");
    if (rooms[journey.room].east>=0) Text(scene,312,168,YELLOW,">");
    if (rooms[journey.room].north>=0)
      Text(scene,156,AdWalkTop(journey.room)-8,YELLOW,"^");
    if (rooms[journey.room].south>=0) Text(scene,156,190,YELLOW,"v");
  }
  for (j=0;j<200;j++) {
    src=scene->body+j*scene->width_internal;
    dst=frame->body+(20+j*2)*frame->width_internal;out=dst;
    for (i=0;i<320;i++) out[i]=src[i]*0x101;
    MemCpy(dst+frame->width_internal,dst,640);
  }
  Box(frame,0,0,640,20,BLUE);
  Box(frame,0,420,640,60,BLUE);
  if (mode!=AD_PLAY) OverlayDraw(frame);
}

U0 DrawIt(CTask *task,CDC *dc)
{
  I64 x=(task->pix_width-640)/2,y=(task->pix_height-480)/2;
  U8 st[80];
  Box(dc,x,y,640,20,BLUE);GrBlot(dc,x,y,frame);
  dc->color=WHITE;
  GrPrint(dc,x+8,y+6,"%s",rooms[journey.room].name);
  GrPrint(dc,x+408,y+6,"AFTER DAVIS  %2d/18",Bits(journey.done));
  Box(dc,x,y+420,640,60,BLUE);
  Text(dc,x+8,y+424,WHITE,line1);Text(dc,x+8,y+436,WHITE,line2);
  if (mode==AD_PLAY && hover_object>=0 && Visible(hover_object))
    Text(dc,x+8,y+448,LTCYAN,objects[hover_object].name);
  StrPrint(st,"> %s_",command);Text(dc,x+8,y+458,YELLOW,st);

}

#define PATH_COLS 76
#define PATH_ROWS 20
#define PATH_NUM (PATH_COLS*PATH_ROWS)
I64 walk_path[PATH_NUM];

I64 PathX(I64 n)
{
  return 10+n%PATH_COLS*4;
}
I64 PathY(I64 n)
{
  return 114+n/PATH_COLS*4;
}

I64 PathNode(I64 x,I64 y)
{
  I64 n,d,best=100000,res=-1;
  for (n=0;n<PATH_NUM;n++) {
    d=AbsI64(PathX(n)-x)+AbsI64(PathY(n)-y);
    if (d<best && AdWalkable(journey.room,PathX(n),PathY(n))) {
      best=d;res=n;
    }
  }
  return res;
}

Bool Route(I64 x,I64 y)
{
  I64 *prev,*queue,head=0,tail=0,start,end,n,m,i,j,dx,dy;
  Bool clear;
  walk_count=0;walk_pos=-1;has_target=FALSE;walk_exit=-1;
  walk_x=0;walk_y=0;
  if (!AdWalkable(journey.room,x,y)) {
    Say("There is something in the way. Choose a clear patch of ground.");
    return FALSE;
  }
  start=PathNode(journey.x,journey.y);end=PathNode(x,y);
  if (start<0 || end<0) return FALSE;
  prev=MAlloc(PATH_NUM*sizeof(I64));queue=MAlloc(PATH_NUM*sizeof(I64));
  MemSet(prev,0xFF,PATH_NUM*sizeof(I64));prev[start]=-2;
  queue[tail++]=start;
  while (head<tail && prev[end]==-1) {
    n=queue[head++];
    for (i=0;i<4;i++) {
      m=n;dx=0;dy=0;
      switch (i) {
	case 0:m--;dx=-1;break;
	case 1:m++;dx=1;break;
	case 2:m-=PATH_COLS;dy=-1;break;
	case 3:m+=PATH_COLS;dy=1;break;
      }
      if (0<=m<PATH_NUM && prev[m]==-1 &&
	    AbsI64(PathX(m)-PathX(n))<=4) {
	clear=TRUE;
	for (j=1;j<=4;j++)
	  if (!AdWalkable(journey.room,PathX(n)+j*dx,PathY(n)+j*dy))
	    clear=FALSE;
	if (clear) {prev[m]=n;queue[tail++]=m;}
      }
    }
  }
  if (prev[end]!=-1) {
    n=end;
    while (n>=0) {walk_path[walk_count++]=n;n=prev[n];}
    walk_pos=walk_count-1;target_x=x;target_y=y;has_target=TRUE;
  }
  Free(prev);Free(queue);
  if (!has_target) Say("You cannot find a clear path there.");
  return has_target;
}

U0 ExitWalk(I64 direction)
{
  I64 x=160,y=170;
  switch (direction) {
    case 0:x=8;break;
    case 1:x=311;break;
    case 2:
      y=AdWalkTop(journey.room);
      while (x<311 && !AdWalkable(journey.room,x,y)) x++;
      break;
    case 3:y=190;break;
  }
  while (y<190 && !AdWalkable(journey.room,x,y)) y++;
  if (Route(x,y)) {walk_exit=direction;pending_object=-1;}
}

U0 Approach(I64 n,I64 verb)
{
  if (n<0) {Say("That is not visible here. Try LOOK or name an object.");
	return;}
  pending_object=n;pending_verb=verb;
  Route(objects[n].x,170);
}

I64 ObjectFind(U8 *st)
{
  I64 i;U8 *p,*end,alias[64];
  for (i=0;i<object_count;i++)
    if (Visible(i)) {
      if (!StrICmp(st,objects[i].name)) return i;
      if (objects[i].item>=0 &&
	    !StrICmp(st,item_names[objects[i].item])) return i;
      p=objects[i].aliases;
      while (*p) {
	end=StrFirstOcc(p,"|");if (!end) end=p+StrLen(p);
	MemCpy(alias,p,end-p);alias[end-p]=0;
	if (!StrICmp(st,alias)) return i;
	p=end;if (*p) p++;
      }
    }
  return -1;
}

U0 Command(U8 *st)
{
  I64 i,n,verb=2;U8 buf[64],*p,*q,*word;
  StrCpy(buf,st);p=buf;
  while (*p==' ') p++;
  n=StrLen(p);while (n && p[n-1]==' ') p[--n]=0;
  if (!*p) {Approach(Nearest,2);return;}
  if (!StrICmp(p,"help")) {mode=AD_HELP;return;}
  if (!StrICmp(p,"inventory") || !StrICmp(p,"i")) {mode=AD_BAG;return;}
  if (!StrICmp(p,"map")) {mode=AD_MAP;return;}
  if (!StrICmp(p,"journal")) {mode=AD_JOURNAL;page=journey.room;return;}
  if (!StrICmp(p,
	"save")) {Save;if (!save_error) Say("Bookmark saved.");return;}
  if (!StrICmp(p,"restore")) {
    if (!Restore) Say(
	"No readable bookmark. Your current journey is unchanged.");return;
  }
  if (!StrICmp(p,"west") || !StrICmp(p,"w")) {Travel(0);return;}
  if (!StrICmp(p,"east") || !StrICmp(p,"e")) {Travel(1);return;}
  if (!StrICmp(p,"north") || !StrICmp(p,"n")) {Travel(2);return;}
  if (!StrICmp(p,"south") || !StrICmp(p,"s")) {Travel(3);return;}
  if (!StrICmp(p,"fix grprint")) {
    if (journey.room==15 && Has(17) && Done(8))
      Award(10,"GrPrint. The corrected command draws its text.",
	    "The compiler is ready for the sprite and release.");
    else Say("That correction belongs at the compiler in the temple hall.");
    return;
  }
  if (!StrICmp(p,"poke 53280") && journey.room==0 && Done(0)) {
    border=(border+1)%16;Say("The Commodore's border changes color.");return;
  }
  if (!StrICmp(p,"look") || !StrICmp(p,"l")) {
    Say(rooms[journey.room].arrival);*line2=0;
    for (i=0;i<object_count;i++)
      if (Visible(i)) {
	if (*line2) CatPrint(line2,", ");
	if (StrLen(line2)+StrLen(objects[i].name)<78)
	  CatPrint(line2,"%s",objects[i].name);
      }
    return;
  }
  word=p;q=StrFirstOcc(p," ");
  if (!q) {Say("Try LOOK, TAKE, TALK or USE followed by an object.");return;}
  *q++=0;while (*q==' ') q++;
  if (!StrICmp(word,"look") || !StrICmp(word,"examine")) verb=0;
  else if (!StrICmp(word,"take") || !StrICmp(word,"get")) verb=1;
  else if (StrICmp(word,"use") && StrICmp(word,"open") &&
	StrICmp(word,"talk") && StrICmp(word,"give")) {
    Say("Try LOOK, TAKE, TALK or USE followed by an object.");return;
  }
  if (!StrNICmp(q,"at ",3) || !StrNICmp(q,"to ",3)) q+=3;
  p=StrIMatch(" on ",q);if (!p) p=StrIMatch(" to ",q);
  if (p) {
    *p=0;
    for (i=0;i<AD_ITEMS;i++)
      if (!StrICmp(q,item_names[i])) break;
    if (i==AD_ITEMS || !Has(i)) {Say(
	"You do not have that item in your bag.");return;}
    selected_item=i;q=p+4;
    if (!ItemFits(i,ObjectFind(q))) {
      Say("That item does not help with this object.");return;
    }
  }
  Approach(ObjectFind(q),verb);
}

U0 FlightKey(I64 ch)
{
  I64 i;
  if (ch=='r' || ch=='R') {
    flight_x=0;flight_y=5;flight_speed=0;flight_gate=0;return;
  }
  if (ch!='w' && ch!='W' && ch!='s' && ch!='S' && ch!=' ') return;
  flight_speed=0;
  if (ch=='w' || ch=='W') flight_speed=-1;
  if (ch=='s' || ch=='S') flight_speed=1;
  flight_x++;flight_y+=flight_speed;
  if (flight_y<0 || flight_y>11) {
    Say("The sparrow left the demonstration. R starts another attempt.");
    flight_x=0;flight_y=5;flight_speed=0;flight_gate=0;return;
  }
  for (i=0;i<4;i++)
    if (flight_x==posts[i]) {
      if (AbsI64(flight_y-gaps[i])>1) {
	Say("The sparrow touched a post. Try a different flap rhythm.");
	flight_x=0;flight_y=5;flight_speed=0;flight_gate=0;return;
      }
      flight_gate++;
    }
  if (flight_x>=24) {
    mode=AD_PLAY;Award(14,"Four gaps, one continuous recording.",
	  "The road east is open. The work can leave the room.");
  }
}

U0 Key(I64 ch,I64 sc)
{
  I64 i,n;
  if (ch==CH_SHIFT_ESC) {quitting=TRUE;return;}
  if (ch==CH_ESC) {
    if (mode==AD_PLAY || mode==AD_TITLE) quitting=TRUE;
    else mode=AD_PLAY;
    *command=0;walk_x=0;walk_y=0;has_target=FALSE;return;
  }
  if (sc==SC_F5 && mode!=AD_TITLE) {
    Save;if (!save_error) Say("Bookmark saved.");return;
  }
  if (sc==SC_F9) {
    if (!Restore) Say("No readable bookmark.");
    return;
  }
  if (mode==AD_TITLE) {
    if (ch=='r' || ch=='R') {if (!Restore) Say("No bookmark. Enter begins.");}
    else if (ch=='\n' || ch==' ') EnterRoom(0);
    return;
  }
  if (mode==AD_END) {if (ch=='\n') page^=1;return;}
  if (mode==AD_FLIGHT) {FlightKey(ch);return;}
  if (mode==AD_PUZZLE) {
    if (sc==SC_CURSOR_LEFT) knob=(knob+KnobCount-1)%KnobCount;
    if (sc==SC_CURSOR_RIGHT) knob=(knob+1)%KnobCount;
    if (sc==SC_CURSOR_UP || ch==' ') PuzzleTurn;
    if (sc==SC_CURSOR_DOWN) PuzzleTurn(-1);
    if (ch=='\n') PuzzleTest;
    return;
  }
  if (mode==AD_JOURNAL) {
    if (sc==SC_CURSOR_LEFT) page=(page+AD_ROOMS-1)%AD_ROOMS;
    if (sc==SC_CURSOR_RIGHT) page=(page+1)%AD_ROOMS;
    return;
  }
  if (mode==AD_BAG) {
    if (sc==SC_CURSOR_LEFT || sc==SC_CURSOR_RIGHT) {
      n=1;if (sc==SC_CURSOR_LEFT) n=-1;
      for (i=0;i<AD_ITEMS;i++) {
	selected_item=(selected_item+n+AD_ITEMS)%AD_ITEMS;
	if (Has(selected_item)) break;
      }
    }
    if (ch=='\n' && Has(selected_item)) Say(item_names[selected_item],
	  "Use it by approaching the appropriate machine or person.");
    return;
  }
  if (mode!=AD_PLAY) return;
  if (has_target && (sc==SC_CURSOR_LEFT || sc==SC_CURSOR_RIGHT ||
	sc==SC_CURSOR_UP || sc==SC_CURSOR_DOWN)) {
    walk_x=0;walk_y=0;has_target=FALSE;
  }
  switch (sc) {
    case SC_F1:mode=AD_HELP;break;
    case SC_F2:mode=AD_JOURNAL;page=journey.room;break;
    case SC_F3:mode=AD_MAP;break;
    case SC_CURSOR_LEFT:walk_x=-2;journey.face=1;break;
    case SC_CURSOR_RIGHT:walk_x=2;journey.face=2;break;
    case SC_CURSOR_UP:walk_y=-1;journey.face=3;break;
    case SC_CURSOR_DOWN:walk_y=1;journey.face=0;break;
  }
  if (walk_x || walk_y) {has_target=FALSE;pending_object=-1;}
  if (ch=='\t') {mode=AD_BAG;return;}
  if (ch=='\n') {Command(command);*command=0;return;}
  if (ch==CH_BACKSPACE) {n=StrLen(command);if (n) command[n-1]=0;return;}
  if (ch==' ' && !*command) {Approach(Nearest,2);return;}
  n=StrLen(command);
  if (32<=ch<127 && n<62) {command[n]=ch;command[n+1]=0;}
  if (mode!=AD_PLAY) {walk_x=0;walk_y=0;has_target=FALSE;}
}

U0 Step()
{
  I64 x=journey.x,y=journey.y,n,tx=target_x,ty=target_y;
  tick++;
  if (mode!=AD_PLAY) return;
  if (has_target) {
    if (walk_pos>=0 && x==PathX(walk_path[walk_pos]) &&
	  y==PathY(walk_path[walk_pos])) walk_pos--;
    if (walk_pos>=0) {
      tx=PathX(walk_path[walk_pos]);ty=PathY(walk_path[walk_pos]);
    }
    walk_x=ClampI64(tx-x,-2,2);walk_y=ClampI64(ty-y,-1,1);
    if (walk_x<0) journey.face=1;
    if (walk_x>0) journey.face=2;
    if (!walk_x && walk_y<0) journey.face=3;
    if (!walk_x && walk_y>0) journey.face=0;
    if (!walk_x && !walk_y) {
      if (walk_pos>=0) {walk_pos--;return;}
      if (walk_exit>=0) {Travel(walk_exit);walk_exit=-1;return;}
      has_target=FALSE;n=pending_object;pending_object=-1;
      if (n>=0) Act(n,pending_verb);
      return;
    }
  }
  x+=walk_x;y+=walk_y;
  if (x<8) {journey.x=8;Travel(0);return;}
  if (x>311) {journey.x=311;Travel(1);return;}
  if (y<AdWalkTop(journey.room)) {
    journey.y=AdWalkTop(journey.room);Travel(2);return;
  }
  if (y>190) {journey.y=190;Travel(3);return;}
  if (AdWalkable(journey.room,x,y)) {
    journey.x=x;journey.y=y;
  } else if (has_target) {
    has_target=FALSE;walk_x=0;walk_y=0;pending_object=-1;
    Say("The path is blocked. Choose another spot.");
  }
  near_object=Nearest;
}

I64 Hit(I64 x,I64 y)
{
  I64 i;
  for (i=0;i<object_count;i++)
    if (Visible(i) && objects[i].left<=x<=objects[i].right &&
	  objects[i].top<=y<=objects[i].bottom) return i;
  return -1;
}

U0 Mouse(I64 x,I64 y,I64 button=0)
{
  I64 n;Room *tmpr=&rooms[journey.room];
  hover_object=-1;
  if (mode!=AD_PLAY) return;
  x=(x-(Fs->pix_width-640)/2)/2;
  y=(y-(Fs->pix_height-480)/2-20)/2;
  if (!(0<=x<320) || !(0<=y<200)) return;
  n=Hit(x,y);hover_object=n;
  if (!button) return;
  if (button==2) {if (n>=0) Act(n,0);return;}
  if (x<12 && tmpr->west>=0) ExitWalk(0);
  else if (x>307 && tmpr->east>=0) ExitWalk(1);
  else if (148<=x<=172 &&
	AdWalkTop(journey.room)-10<=y<=AdWalkTop(journey.room) &&
	tmpr->north>=0) ExitWalk(2);
  else if (y>187 && tmpr->south>=0) ExitWalk(3);
  else if (n>=0) Approach(n,2);
  else {pending_object=-1;Route(x,y);}
}

U0 Init()
{
  I64 i;
  MemSet(&journey,0,sizeof(Journey));MemSet(rooms,0,sizeof(rooms));
  MemSet(objects,0,sizeof(objects));object_count=0;WorldInit;
  journey.x=160;journey.y=178;journey.visited=1;
  for (i=0;i<4;i++) journey.order[i]=i;
  mode=AD_TITLE;near_object=-1;selected_item=0;puzzle=0;knob=0;page=0;
  tick=0;walk_x=0;walk_y=0;walk_count=0;walk_pos=-1;walk_exit=-1;
  target_x=160;target_y=178;
  pending_object=-1;pending_verb=2;hover_object=-1;border=BLUE;
  flight_x=0;flight_y=5;flight_speed=0;flight_gate=0;
  has_target=FALSE;quitting=FALSE;save_error=FALSE;*command=0;
  Say("Enter begins a new journey. R reads your last bookmark.");
}

U0 AfterDavis()
{
  I64 msg,arg1,arg2,sc;F64 next;
  SettingsPush;
  scene=NULL;frame=NULL;
  try {
    AutoComplete;WinBorder;WinMax;DocCursor;DocClear;FlushMsgs;
    Init;scene=DCNew(320,200);frame=DCNew(640,480);
    Paint;Fs->draw_it=&DrawIt;next=tS;
    while (!quitting) {
      while (msg=ScanMsg(&arg1,&arg2,1<<MSG_KEY_DOWN+1<<MSG_KEY_UP+
	    1<<MSG_MS_L_DOWN+1<<MSG_MS_R_DOWN+1<<MSG_MS_MOVE)) {
	sc=arg2.u8[0];
	if (msg==MSG_KEY_DOWN) Key(arg1,sc);
	if (msg==MSG_KEY_UP) {
	  if (sc==SC_CURSOR_LEFT || sc==SC_CURSOR_RIGHT) walk_x=0;
	  if (sc==SC_CURSOR_UP || sc==SC_CURSOR_DOWN) walk_y=0;
	}
	if (msg==MSG_MS_L_DOWN) Mouse(arg1,arg2,1);
	if (msg==MSG_MS_R_DOWN) Mouse(arg1,arg2,2);
	if (msg==MSG_MS_MOVE) Mouse(arg1,arg2);
      }
      if (tS>=next) {Step;Paint;next=tS+0.05;}
      Sleep(5);
    }
    if (mode!=AD_TITLE) Save;
  } catch
    PutExcept;
  SettingsPop;DCDel(scene);DCDel(frame);scene=NULL;frame=NULL;
}

AfterDavis;
