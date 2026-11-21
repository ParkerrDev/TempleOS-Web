#define AD_ROOMS 20
#define AD_OBJECTS 64
#define AD_ITEMS 24
#define AD_PLAY 1
#define AD_TITLE 0
#define AD_BAG 2
#define AD_PUZZLE 3
#define AD_JOURNAL 4
#define AD_MAP 5
#define AD_HELP 6
#define AD_END 7
#define AD_FLIGHT 8

class Journey
{
  I64 stamp,room,x,y,bag,done,secrets,visited,face;
  I64 circuit[3],ticket[2],axis[3],order[4],notes[4];
} journey;

class Room
{
  U8 *name,*year,*arrival,*history[3];
  I64 west,east,north,south;
} rooms[AD_ROOMS];

class Object
{
  U8 *name,*aliases,*look,*detail;
  I64 room,x,y,sprite,item,action,left,top,right,bottom;
} objects[AD_OBJECTS];

U8 *item_names[AD_ITEMS]={"Cassette","Video lead","Library card",
      "Assembly manual","School disk","Circuit diagram","Resistor",
      "Motor drawing","Work badge","Paper roll","Ink ribbon","Test ticket",
      "Caliper","Motor","Steel brace","Survey notes","Boot disk",
      "Source listing","Lyre string","Archive key","Sparrow sprite",
      "Recording tape","Release disk","Photograph"};
I64 item_sprites[AD_ITEMS]={0,5,9,2,1,9,4,9,7,9,4,3,
      4,4,4,2,1,2,5,7,8,0,1,9};
I64 object_count,mode,near_object,selected_item,puzzle,knob,page,tick;
I64 walk_x,walk_y,target_x,target_y,pending_object,hover_object;
I64 flight_x,flight_y,flight_speed,flight_gate;
I64 walk_count,walk_pos,walk_exit;
I64 note_pitch[7]={60,62,64,65,67,69,71};
Bool has_target,quitting,save_error;
U8 line1[80],line2[80],command[64];

U0 Say(U8 *a,U8 *b="")
{
  StrCpy(line1,a);StrCpy(line2,b);
}

Bool Has(I64 item)
{
  return Bt(&journey.bag,item);
}

Bool Done(I64 n)
{
  return Bt(&journey.done,n);
}

U0 Save()
{
  journey.stamp='ADVIS2';
  save_error=!FileWrite("~/AfterDavis2.SAV",&journey,sizeof(Journey));
  if (save_error) Say("Could not write the bookmark. Check free disk space.");
}

U0 Award(I64 flag,U8 *a,U8 *b="")
{
  Bts(&journey.done,flag);Say(a,b);Save;
}

U0 Receive(I64 item,U8 *a,U8 *b="")
{
  Bts(&journey.bag,item);selected_item=item;Say(a,b);Save;
}

U0 Secret(I64 n,U8 *a,U8 *b)
{
  Bts(&journey.secrets,n);Say(a,b);Save;
}

U0 RoomSet(I64 n,U8 *name,U8 *year,I64 west,I64 east,I64 north,I64 south,
      U8 *arrival,U8 *h1,U8 *h2,U8 *h3)
{
  Room *tmpr=&rooms[n];
  tmpr->name=name;tmpr->year=year;tmpr->arrival=arrival;
  tmpr->west=west;tmpr->east=east;tmpr->north=north;tmpr->south=south;
  tmpr->history[0]=h1;tmpr->history[1]=h2;tmpr->history[2]=h3;
}

U0 ObjectAdd(I64 room,I64 x,U8 *name,U8 *aliases,U8 *look,U8 *detail,
      I64 left,I64 top,I64 right,I64 bottom,
      I64 item=-1,I64 sprite=-1,I64 action=0)
{
  Object *tmpo=&objects[object_count++];
  tmpo->room=room;tmpo->x=x;tmpo->y=151;
  tmpo->name=name;tmpo->aliases=aliases;tmpo->look=look;tmpo->detail=detail;
  tmpo->item=item;tmpo->sprite=sprite;tmpo->action=action;
  tmpo->left=left;tmpo->top=top;tmpo->right=right;tmpo->bottom=bottom;
}

U0 WorldInit()
{
  object_count=0;
  RoomSet(0,"BEDROOM","Teenage years",1,-1,-1,-1,
      "The Commodore is on. The television has a blank screen.",
      "Terry learned assembly language on a Commodore 64.",
      "He also used an Apple II at school.",
      "The rooms, conversations and repairs are imagined scenes.");
  RoomSet(1,"NEIGHBORHOOD","Teenage years",3,0,2,4,
      "School is north. The library is west. Home is east.",
      "Terrence Andrew Davis was born December 15, 1969.",
      "His family moved to Arizona during his childhood.",
      "This street is an invented setting for those years.");
  RoomSet(2,"SCHOOL COMPUTER LAB","Teenage years",-1,3,-1,1,
      "An Apple II waits at the end of the bench.",
      "Davis recalled using an Apple II before his Commodore.",
      "A small machine let him examine how programs worked.",
      "The sprite-transfer exercise is a game puzzle.");
  RoomSet(3,"PUBLIC LIBRARY","Teenage years",2,1,-1,-1,
      "The librarian is sorting a stack of returned computer books.",
      "In his System Guide, Davis demonstrates memory inspection.",
      "The C64 border-color register is at decimal address 53280.",
      "His earliest computer stories survive in recorded talks.");
  RoomSet(4,"ASU COURTYARD","University years",1,6,5,7,
      "The laboratory is north. The workshop is east.",
      "Davis studied computer systems engineering at ASU.",
      "He also earned a master's in electrical engineering.",
      "He described his graduate focus as control systems.");
  RoomSet(5,"ELECTRONICS LAB","University years",-1,6,-1,4,
      "The motor controller's indicator stays dark.",
      "Davis's engineering education included embedded systems.",
      "The circuit and laboratory exercise here are invented.",
      "Reading the circuit drawing supplies the puzzle's rule.");
  RoomSet(6,"CAMPUS WORKSHOP","University years",4,-1,5,-1,
      "A three-axis drawing is pinned above the workbench.",
      "Davis later combined mechanical, software and electrical work.",
      "A stepper motor advances through a sequence of phases.",
      "The workshop compresses several learning experiences.");
  RoomSet(7,"TICKETMASTER","1990-1996",4,8,9,-1,
      "A technician needs one usable test ticket before the doors "
	"open.",
      "Davis dates his Ticketmaster employment to 1990-1996.",
      "He worked on software, hardware and mechanical systems.",
      "The venue, technician and faulty printer are fictional.");
  RoomSet(8,"TICKET PRINTER","1990-1996",7,-1,10,9,
      "The paper spindle is bare. A proof is pinned beside the "
	"printer.",
      "Ticketmaster appears in Davis's own AboutTempleOS account.",
      "The coupled drums turn together until the clutch disengages.",
      "This printer puzzle illustrates his mix of engineering skills.");
  RoomSet(9,"BACKSTAGE","1990-1996",-1,8,-1,7,
      "The technician listens to the printer through the wall.",
      "Davis's career included practical equipment engineering.",
      "The show's row and seat numbers belong to this fiction.",
      "The inventory items are props, not documented possessions.");
  RoomSet(10,"H.A.R.E. WORKSHOP","1996-2001",8,11,12,-1,
      "Three axes. One cutter. The drawing gives their home offsets.",
      "In 1996-97 Davis designed a three-axis milling machine.",
      "His H.A.R.E. company included its CAD/CAM software.",
      "He dates SimStructure to 2000-2001.");
  RoomSet(11,"STRUCTURAL MODEL","2000-2001",10,-1,-1,-1,
      "The canyon is a structural model. Its bridge has an open "
	"triangle.",
      "Davis's TempleOS distribution includes the Span simulation.",
      "He also worked at Xytec, 1997-99, on imaging equipment.",
      "This walk through a model is an imagined visualization.");
  RoomSet(12,"HOME WORKBENCH","2000s",10,13,14,17,
      "A machine is waiting for a boot disk. Its entire source is "
	"nearby.",
      "Davis began the operating-system project in the early 2000s.",
      "Its names included J Operating System and LoseThos.",
      "Davis lived with schizophrenia. His illness is not a game "
	"mechanic.");
  RoomSet(13,"SOURCE ARCHIVE","2000s-2013",12,-1,15,-1,
      "Four disk labels have separated from their envelopes.",
      "The project became SparrowOS before taking the TempleOS name.",
      "Archived pages preserve names and dates across that history.",
      "An archive capture's date need not be a release date.");
  RoomSet(14,"TEMPLE COURTYARD","TempleOS",-1,15,16,12,
      "A bird-shaped cursor is waiting on a blank drawing surface.",
      "The TempleOS Charter specifies 640 by 480 and sixteen colors.",
      "Davis described the system as a religious offering.",
      "This courtyard is a place inside the game's visualization.");
  RoomSet(15,"TEMPLE HALL","TempleOS",14,16,-1,13,
      "The compiler stopped at a misspelled name. The listing is open.",
      "HolyC programs can be compiled and run interactively.",
      "DolDoc documents can contain links, code and sprites.",
      "Davis wrote the compiler, editor, kernel and much of the "
	"software.");
  RoomSet(16,"MUSIC GARDEN","TempleOS",15,-1,-1,14,
      "A lyre is missing one string. Four notes are cut into its "
	"stand.",
      "TempleOS includes music, games and an oracle interface.",
      "The oracle's random output was meaningful to Davis.",
      "The garden's puzzle and its hidden message are fictional.");
  RoomSet(17,"RECORDING DESK","2013-2017",-1,18,12,-1,
      "The camera points at the monitor. A blank tape lies on the "
	"desk.",
      "Davis recorded demonstrations and streamed his programming.",
      "His archive includes an April 8, 2017 Hitbox announcement.",
      "The flight demonstration in this game is invented.");
  RoomSet(18,"OREGON ROAD","2017-2018",17,19,-1,-1,
      "The road continues east. In your bag is a copy of the work.",
      "Davis experienced homelessness during his final years.",
      "He died in The Dalles, Oregon, on August 11, 2018, aged 48.",
      "The surviving records leave his intent uncertain.");
  RoomSet(19,"THE OPEN SOURCE","After 2018",18,-1,-1,-1,
      "The desk is quiet. The source can still be opened.",
      "TempleOS and recordings of Davis remain available.",
      "The game uses his own account for his engineering career.",
      "Source notes document the history behind these imagined scenes.");
  ObjectAdd(0,65,"cassette","tape","A cassette marked SPRITE.",
	"Its leader is intact. There may be room for one small program.",
	54,134,76,155,0,
	AD_CASSETTE);
  ObjectAdd(0,160,"Commodore","computer|c64|television",
	"The video socket has no lead.",
	"The BASIC prompt will come up when the television is connected.",
	128,82,211,146,-1,
	-1,1);
  ObjectAdd(0,255,"desk drawer","drawer|desk",
	"A library card is under an exercise book.",
	"The library is across the neighborhood.",
	230,113,280,155,2,AD_PAPER);
  ObjectAdd(1,65,"tool box","tools|lead|cable",
	"A video lead is coiled in the tool box.",
	"Its plugs fit the Commodore and the television.",
	40,120,90,155,1,AD_WIRE);
  ObjectAdd(1,160,"street sign","sign|tree",
	"The school is north; the library is west.",
	"The bus south will take you forward to the university years.",
	143,107,173,153,-1,-1,
	20);
  ObjectAdd(1,255,"bus stop","bus|stop",
	"The timetable has the next chapter penciled beneath it.",
	"Finish the sprite program before leaving for ASU.",
	230,80,280,146,-1,-1,21);
  ObjectAdd(2,65,"school disk","disk|floppy",
	"A reusable disk sits beside the Apple II.",
	"Take it home to hold your sprite program.",
	54,134,76,155,4,AD_DISK);
  ObjectAdd(2,160,"Apple II","apple|computer",
	"The school's computer is ready to display your work.",
	"Make the sprite on the Commodore, then bring the disk here.",
	128,82,211,146,-1,-1,2);
  ObjectAdd(2,255,"blackboard","board",
	"Eight bits make a byte. A row of eight dots makes a sprite row.",
	"A number can describe a picture, if you agree on how to read "
	"it.",
	73,20,247,71,-1,-1,22);
  ObjectAdd(3,65,"librarian","person|woman",
	"The librarian puts a finger on the borrowing register.",
	"Have your library card ready.",
	35,82,95,146,-1,-1,3);
  ObjectAdd(3,160,"reference shelf","shelf|books",
	"Assembly language manuals fill the bottom shelf.",
	"Borrowing one requires your card.",
	128,39,189,146,-1,-1,3);
  ObjectAdd(3,255,"return slot","slot","A torn index card reads POKE 53280.",
	"The rest of the instruction is missing.",
	230,113,280,146,-1,-1,23);
  ObjectAdd(4,65,"notice board","board|notice",
	"The lab is waiting for a working motor controller.",
	"A powered circuit and a calibrated motor complete the exercise.",
	40,80,90,146,-1,
	-1,24);
  ObjectAdd(4,160,"student","person|engineer",
	"A student is tracing a square wave in a notebook.",
	"Talk to him about the circuit.",
	147,110,174,155,-1,-1,4);
  ObjectAdd(4,255,"campus gate","gate",
	"Beyond the gate is your first engineering job.",
	"The circuit and workshop tests must be complete.",
	227,82,283,146,-1,-1,25);
  ObjectAdd(5,65,"component tray","tray|resistor",
	"A resistor has brown, black and red bands.",
	"The diagram says the input needs a one-kilohm resistor.",
	54,134,76,155,6,AD_TOOL);
  ObjectAdd(5,160,"controller","circuit|panel",
	"Three switches choose the path through the controller.",
	"The drawing says ON, OFF, ON, then test.",
	128,82,211,146,-1,-1,5);
  ObjectAdd(5,255,"oscilloscope","scope",
	"Its trace is flat until the controller gets power.",
	"Once the controller works, a square wave will be visible.",
	217,86,293,146,-1,-1,26);
  ObjectAdd(6,65,"motor drawing","drawing|paper",
	"X=2, Y=1, Z=3 is written beside the home marks.",
	"Keep the drawing for the mill you will build later.",
	54,133,77,155,7,AD_PAPER);
  ObjectAdd(6,160,"stepper motor","motor|bench",
	"A motor steps through four phases.",
	"The powered controller can bring it to its home position.",
	124,76,197,146,-1,-1,6);
  ObjectAdd(6,255,"parts bin","bin|string",
	"A length of fine wire is wound around a wooden spool.",
	"It has the same spring as an instrument string.",
	230,113,280,155,18,AD_WIRE);
  ObjectAdd(7,65,"receptionist","person|desk",
	"The receptionist checks the engineer's work order.",
	"The printer is east. The technician is north.",
	21,82,109,146,-1,-1,7);
  ObjectAdd(7,160,"paper stock","paper|roll",
	"A fresh roll of ticket stock waits on a trolley.",
	"The printer's empty spindle needs this roll.",
	133,80,187,155,9,AD_PAPER);
  ObjectAdd(7,255,"venue plan","plan|poster",
	"The approved proof reads ROW 3, SEAT 1.",
	"A shaft turns both drums. The clutch moves only the seat drum.",
	230,80,280,146,-1,
	-1,27);
  ObjectAdd(8,65,"ink ribbon","ribbon|ink",
	"An unopened ribbon is on the service shelf.",
	"It fits the printer beside it.",
	44,79,86,155,10,AD_TOOL);
  ObjectAdd(8,160,"printer","press|drums",
	"The printer needs stock, ink and an authorized work badge.",
	"Once loaded, its proof must read ROW 3, SEAT 1.",
	124,76,197,146,-1,-1,8);
  ObjectAdd(8,255,"proof clip","proof|clip",
	"The clip will hold the first usable ticket.",
	"Show the technician a correct proof before leaving.",
	230,80,280,146,-1,-1,28);
  ObjectAdd(9,65,"technician","person|man","The technician checks his watch.",
	"He needs a correct ticket, not a description of the fault.",
	52,109,79,155,-1,-1,9);
  ObjectAdd(9,160,"equipment case","case|tape",
	"A recording tape rests inside the equipment case.",
	"The technician will let you take it after the printer is fixed.",
	134,112,186,155,-1,
	AD_CASSETTE,10);
  ObjectAdd(9,255,"stage door","door|music",
	"You hear a three-note sound check through the stage door.",
	"The intervals will turn up again in a much smaller speaker.",
	238,79,274,146,-1,-1,
	29);
  ObjectAdd(10,65,"mill","machine|axes",
	"The three axes have lost their home offsets.",
	"Use the caliper and the drawing from the campus workshop.",
	38,77,99,146,-1,-1,11);
  ObjectAdd(10,160,"stock rack","rack|brace",
	"A steel brace waits to be cut to length.",
	"A calibrated mill can prepare it for the model bridge.",
	121,62,200,155,-1,AD_TOOL,
	12);
  ObjectAdd(10,255,"simulation terminal","terminal|computer",
	"A structure model is open. One diagonal is missing.",
	"The east doorway enters the model.",
	222,82,307,146,-1,-1,30);
  ObjectAdd(11,65,"survey post","post|notes",
	"The sketch shows a triangle with one side absent.",
	"A frame with only four sides can shear. A diagonal holds it.",
	53,132,77,155,15,
	AD_BOOK);
  ObjectAdd(11,160,"bridge","truss|span",
	"The bridge's near bay is a four-sided frame.",
	"Fit the prepared brace, then try the span.",
	89,104,231,187,-1,-1,13);
  ObjectAdd(11,255,"far bank","bank|rock",
	"A small box sits on the far side of the bridge.",
	"Reach it after the truss is braced.",
	244,133,266,155,-1,AD_DISK,14);
  ObjectAdd(12,65,"boot machine","machine|computer",
	"A bare machine. The boot drive is empty.",
	"The disk from the structural model belongs here.",
	32,82,117,146,-1,-1,15);
  ObjectAdd(12,160,"source drawer","drawer|listing",
	"The complete source listing is in the drawer.",
	"The compiler can use this to resolve its missing name.",
	134,112,186,155,17,AD_BOOK);
  ObjectAdd(12,255,"work journal","journal|book",
	"A journal records work, illness and attempts to begin again.",
	"F2 opens the historical notes for this chapter.",
	230,94,280,146,-1,-1,31);
  ObjectAdd(13,65,"disk envelopes","envelopes|labels",
	"Four envelopes: J OS, LoseThos, SparrowOS, TempleOS.",
	"Put their names into chronological order.",
	34,70,96,146,-1,-1,16);
  ObjectAdd(13,160,"archive drawer","drawer|key",
	"A key is taped to the back of an archive card.",
	"The final desk has a matching lock.",
	125,103,196,155,19,AD_KEY);
  ObjectAdd(13,255,"photograph","photo|print",
	"Terry holds a Commodore monitor in an undated photograph.",
	"The actual image survives; its date remains uncertain.",
	244,133,266,155,23,AD_PAPER);
  ObjectAdd(14,65,"drawing easel","easel|sprite",
	"The easel has a square grid and a little bird outline.",
	"A running machine and a working compiler can draw it.",
	40,75,90,146,-1,-1,17);
  ObjectAdd(14,160,"fountain","water|pool",
	"Sixteen tiles surround the water.",
	"A marked stone reads 640 by 480.",
	128,95,192,157,-1,-1,32);
  ObjectAdd(14,255,"courtyard gate","gate|arch",
	"The garden and the hall share a narrow path.",
	"The garden is north. The hall is east.",
	227,82,283,146,-1,-1,33);
  ObjectAdd(15,65,"compiler","terminal|computer",
	"The listing says GrPrint. The command says GrPrnit.",
	"Read the source, then type FIX GRPRINT.",
	32,82,117,146,-1,-1,18);
  ObjectAdd(15,160,"document","doldoc|book",
	"A document holds code, text, a live link and an image.",
	"Two dollar signs print one literal dollar in HolyC source.",
	135,94,185,146,-1,-1,34);
  ObjectAdd(15,255,"release desk","release|desk",
	"A release needs a boot, compiler, sprite, music and labels.",
	"The pieces of one person's system must work together.",
	230,80,280,146,-1,-1,19);
  ObjectAdd(16,65,"lyre","instrument|string",
	"A broken string lies under the stand.",
	"Fit the spare wire, then play C, E, G, C.",
	45,66,85,146,-1,-1,35);
  ObjectAdd(16,160,"oracle","random|stand",
	"The stand offers a random word each time you use it.",
	"Davis gave such output religious significance.",
	134,91,186,147,-1,-1,36);
  ObjectAdd(16,255,"sparrow nest","nest|bird",
	"The sparrow has collected odd pieces of label paper.",
	"Three fragments still have website names on them.",
	234,89,276,146,-1,-1,37);
  ObjectAdd(17,65,"camera","video|recorder","The camera's red light is dark.",
	"Load a tape and put a complete release on the desk.",
	45,75,83,146,-1,-1,38);
  ObjectAdd(17,160,"monitor","computer|screen",
	"The little sprite is ready for its demonstration.",
	"Guide the bird through four marked gaps while the camera rolls.",
	127,82,211,146,-1,
	-1,39);
  ObjectAdd(17,255,"microphone","mic|audio",
	"The microphone is close enough to hear the keys.",
	"The surviving recordings include long stretches of programming.",
	241,86,270,146,-1,
	-1,40);
  ObjectAdd(18,65,"road marker","sign|road",
	"The Dalles, Oregon. The notebook's last dated page is 2018.",
	"The game's final record is east.",
	48,102,84,149,-1,-1,41);
  ObjectAdd(18,160,"bench","seat",
	"There is room to sit and read the notebook.",
	"Press F2 to read the historical account.",
	131,103,189,146,-1,-1,42);
  ObjectAdd(18,255,"archive box","box","A place to leave a copy of the work.",
	"The source and recordings outlast the machine that made them.",
	230,112,280,146,-1,-1,
	43);
  ObjectAdd(19,65,"locked drawer","drawer|lock",
	"The archive key fits this lock.",
	"There is space for a photograph beside the code.",
	39,112,91,146,-1,-1,44);
  ObjectAdd(19,160,"open source","source|computer|desk",
	"The cursor is waiting at a HolyC prompt.",
	"Open the source to finish this journey.",
	127,82,211,146,-1,-1,45);
  ObjectAdd(19,255,"empty chair","chair","The chair faces the monitor.",
	"The program can be read, changed, and run again.",
	241,108,269,146,-1,-1,46);
}

Bool Visible(I64 n)
{
  Object *tmpo=&objects[n];
  return tmpo->room==journey.room &&
	(tmpo->item<0 || !Has(tmpo->item));
}

I64 Nearest()
{
  I64 i,d,best=100000,res=-1;
  for (i=0;i<object_count;i++)
    if (Visible(i)) {
      d=AbsI64(journey.x-objects[i].x)+AbsI64(journey.y-objects[i].y);
      if (d<best) {best=d;res=i;}
    }
  if (best>62) return -1;
  return res;
}

U0 EnterRoom(I64 n,I64 x=160,I64 y=178)
{
  y=MaxI64(y,AdWalkTop(n));
  while (y<190 && !AdWalkable(n,x,y)) y++;
  journey.room=n;journey.x=x;journey.y=y;
  walk_count=0;walk_pos=-1;walk_exit=-1;
  Bts(&journey.visited,n);mode=AD_PLAY;
  has_target=FALSE;walk_x=0;walk_y=0;pending_object=-1;
  Say(rooms[n].arrival);Save;
}

Bool ExitAllowed(I64 from,I64 to)
{
  if (from==1 && to==4 && !Done(1))
    Say("The sprite still needs its school demonstration.",
	"Connect the Commodore, borrow the manual, then use the Apple "
	"II.");
  else if (from==4 && to==7 && !Done(3))
    Say("The lab and workshop exercise is still open.",
	"Power the controller and home the motor before taking the job.");
  else if (from==8 && to==10 && !Done(5))
    Say("The technician is waiting for the approved proof.",
	"Take a usable ticket backstage before moving on.");
  else if (from==10 && to==12 && !Done(7))
    Say("Finish the mill and the structural model first.",
	"The far bank holds the next part of the journey.");
  else if (from==17 && to==18 && !Done(14))
    Say("The demonstration has not been recorded yet.",
	"Prepare the camera and guide the sparrow through its course.");
  else return TRUE;
  return FALSE;
}

U0 Travel(I64 direction)
{
  Room *tmpr=&rooms[journey.room];
  I64 n=-1,x=160,y=178;
  switch (direction) {
    case 0:n=tmpr->west;x=304;y=journey.y;break;
    case 1:n=tmpr->east;x=16;y=journey.y;break;
    case 2:n=tmpr->north;y=185;break;
    case 3:n=tmpr->south;y=146;break;
  }
  if (n<0) Say("There is no way through on that side.");
  else if (ExitAllowed(journey.room,n)) EnterRoom(n,x,y);
  walk_x=0;walk_y=0;has_target=FALSE;
}

U0 PuzzleOpen(I64 n)
{
  puzzle=n;knob=0;mode=AD_PUZZLE;walk_x=0;walk_y=0;has_target=FALSE;
}

Bool ItemFits(I64 item,I64 object)
{
  I64 mask=0;
  if (object<0) return FALSE;
  switch (objects[object].action) {
    case 1:mask=1<<0+1<<1+1<<3+1<<4;break;
    case 2:mask=1<<4;break;
    case 3:mask=1<<2;break;
    case 5:mask=1<<5+1<<6;break;
    case 6:mask=1<<7;break;
    case 8:mask=1<<8+1<<9+1<<10;break;
    case 9:mask=1<<11;break;
    case 11:mask=1<<7+1<<12+1<<13;break;
    case 13:mask=1<<14+1<<15;break;
    case 15:mask=1<<16;break;
    case 18:mask=1<<17;break;
    case 19:mask=1<<20;break;
    case 35:mask=1<<18;break;
    case 38:mask=1<<21+1<<22;break;
    case 44:mask=1<<19+1<<23;break;
  }
  return Bt(&mask,item);
}

U0 Act(I64 n,I64 verb=2)
{
  Object *tmpo;
  if (n<0 || n>=object_count || !Visible(n)) {
    Say("Walk closer to something you can examine.");return;
  }
  tmpo=&objects[n];
  if (!verb) {
    Say(tmpo->look,tmpo->detail);
    if (tmpo->action==23) Secret(0,tmpo->look,tmpo->detail);
    if (tmpo->action==29) Secret(1,tmpo->look,tmpo->detail);
    if (tmpo->action==34) Secret(2,tmpo->look,tmpo->detail);
    if (tmpo->action==37) Secret(3,tmpo->look,tmpo->detail);
    if (tmpo->action==46) Secret(4,tmpo->look,tmpo->detail);
    return;
  }
  if (tmpo->item>=0) {
    Receive(tmpo->item,tmpo->look,"You put it in your bag.");return;
  }
  if (verb==1) {Say("That belongs in the room.",tmpo->detail);return;}
  switch (tmpo->action) {
    case 1:
      if (Done(0)) Say("READY. The sprite program is on your disk.",
	    "The school computer can show it. Try POKE 53280 for the border.");
      else if (!Has(0) || !Has(1) || !Has(3) || !Has(4))
	Say("The program needs its cassette, lead, manual and a disk.",
	    "Search home, borrow a book and visit the school computer lab.");
      else Award(0,"The screen clears. Nine rows of bytes make a sparrow.",
	    "You save it on the disk. Take it to the school Apple II.");
      break;
    case 2:
      if (!Done(0)) Say("The disk has no program yet.",
	"Use the Commodore at home to write it.");
      else Award(1,"Your bird appears on the school's screen.",
	    "The bus south of the neighborhood leads to university.");
      break;
    case 3:
      if (!Has(2)) Say(
	"Librarian: Bring your card and I can lend you the manual.");
      else if (Has(3)) Say(
	"Librarian: The instruction table is near the back of the "
	"manual.");
      else Receive(3,"Librarian: The instruction table is near the back.",
	    "She stamps the card and hands you the assembly manual.");
      break;
    case 4:
      Receive(5,"Student: The path is ON, OFF, ON. Check the resistor first.",
	    "He tears out the circuit diagram and hands it over.");break;
    case 5:
      if (Done(2)) Say(
	"The trace is steady. The controller is ready for the motor.");
      else if (!Has(5) || !Has(6)) Say(
	"Bring the circuit diagram and the correct resistor.");
      else PuzzleOpen(0);
      break;
    case 6:
      if (!Done(2) || !Has(7)) Say(
	"The motor needs a powered controller and its drawing.");
      else {Bts(&journey.bag,13);Award(3,
	"The phases advance. The motor finds its home mark.",
	    "The workshop test is complete. The campus gate is open.");}
      break;
    case 7:
      Receive(8,"Receptionist: Take this work badge. The printer is through "
	"there.",
	    "The approved proof is on the wall. Find the technician "
	"afterward.");break;
    case 8:
      if (Done(4)) Say(
	"The proof is correct. Take it to the technician backstage.");
      else if (!Has(8) || !Has(9) || !Has(10))
	Say("You need your badge, paper stock and the replacement ribbon.");
      else PuzzleOpen(1);
      break;
    case 9:
      if (!Has(11)) Say(
	"Technician: Bring me the proof. I need to see the numbers.");
      else {Bts(&journey.bag,12);Award(5,
	"Technician: Row three, seat one. That will do.",
	    "He gives you a caliper. The north exit from the printer is "
	"open.");}
      break;
    case 10:
      if (!Done(5)) Say("Technician: Let's get the printer working first.");
      else Receive(21,"Technician: Take the spare tape. We have plenty.");
      break;
    case 11:
      if (Done(6)) Say("All three home offsets are set. The mill is ready.");
      else if (!Has(12) || !Has(7) || !Has(13))
	Say("Bring the caliper, motor and three-axis drawing.");
      else PuzzleOpen(2);
      break;
    case 12:
      if (!Done(6)) Say("Calibrate the mill before cutting the brace.");
      else Receive(14,"The cutter makes a straight diagonal brace.",
	    "Carry it east into the structural model.");
      break;
    case 13:
      if (!Has(14) || !Has(15)) Say(
	"The bridge needs a brace and the survey sketch.");
      else Award(7,
	"The diagonal closes the triangle. The bridge holds its load.",
	    "The far-bank box is within reach.");
      break;
    case 14:
      if (!Done(7)) Say(
	"The unbraced span twists. You step back onto firm ground.");
      else Receive(16,"There is a boot disk in the box.",
	    "The workshop's north door leads to the home computer.");
      break;
    case 15:
      if (!Has(16)) Say(
	"The drive is empty. Check the far bank of the model.");
      else Award(8,
	"The machine boots into a prompt. Every file is accessible.",
	    "The source drawer and the compiler in the hall are next.");
      break;
    case 16:
      if (Done(9)) Say("The labels read J OS, LoseThos, SparrowOS, TempleOS.");
      else PuzzleOpen(3);
      break;
    case 17:
      if (!Done(8) || !Done(10)) Say(
	"The drawing command needs the booted machine and compiler.");
      else {Bts(&journey.bag,20);Award(11,
	"A sparrow appears, one row of colored pixels at a time.",
	    "You keep the sprite. It will fly in the recording.");}
      break;
    case 18:
      if (!Done(8) || !Has(17)) Say(
	"Boot the home machine and bring its source listing.");
      else Say("The listing names GrPrint. The typed command has two letters "
	"swapped.",
	    "Type FIX GRPRINT to correct the command.");
      break;
    case 19:
      if (!Done(8) || !Done(9) || !Done(10) || !Done(11) || !Done(12))
	Say("The release is still missing a part.",
	    "Boot, labels, compiler, sprite and music must all be ready.");
      else {Bts(&journey.bag,22);Award(13,
	"The release disk is ready. All its parts work together.",
	    "Take it to the recording desk south of the home workshop.");}
      break;
    case 21:Travel(3);break;
    case 25:Travel(3);break;
    case 26:
      if (Done(2)) Say("A clean square wave. The motor controller can step.");
      else Say("A flat trace. Check the controller beside it.");
      break;
    case 28:
      if (Done(4)) Receive(11,"You take a second copy of the approved proof.");
      else Say("The proof clip is empty. Fix and align the printer.");
      break;
    case 31:
      mode=AD_JOURNAL;page=journey.room;
      break;
    case 32:Secret(5,
	"Sixteen colors. Six hundred forty by four hundred eighty.",
	  "The figures match the Charter. The tile with the bird is loose.");
	break;
    case 35:
      if (!Has(18)) Say(
	"The lyre needs a string. There was a spool in the campus "
	"workshop.");
      else if (Done(12)) Say(
	"The lyre plays its four notes through one speaker.");
      else {PuzzleOpen(4);Say(
	"The string holds. Play the engraved notes in order.");}
      break;
    case 36:
      switch (RandU16%4) {
	case 0:Say("The oracle prints: SPARROW.",
	"A random word. Terry gave this kind of output religious "
	"meaning.");break;
	case 1:Say("The oracle prints: BRIDGE.",
	"The result changes when you ask again.");break;
	case 2:Say("The oracle prints: SOURCE.",
	"The record contains the word; its meaning is left to its "
	"reader.");break;
	case 3:Say("The oracle prints: RETURN.",
	"You can return to every earlier room.");break;
      }
      break;
    case 38:
      if (!Has(21) || !Done(13)) Say(
	"The camera needs a recording tape and the completed release.");
      else {Award(15,"The red recording light comes on.",
	"Use the monitor to start the demonstration.");}
      break;
    case 39:
      if (!Done(15)) Say(
	"Prepare the camera before starting the demonstration.");
      else {mode=AD_FLIGHT;flight_x=0;flight_y=5;flight_speed=0;flight_gate=0;}
      break;
    case 42:mode=AD_JOURNAL;page=journey.room;break;
    case 43:Say("You leave a second copy of the release in the archive box.",
	  "The east path leads to the preserved desk.");break;
    case 44:
      if (!Has(19)) Say("The archive key was left in the source room.");
      else if (!Has(23)) Say(
	"The drawer opens. The photograph is still in the source "
	"archive.");
      else Award(16,"The photograph sits beside the source listing.",
	    "Its date is uncertain. Its subject is unmistakably Terry.");
      break;
    case 45:
      if (!Done(14)) Say("The recording is unfinished. You can return west.");
      else {mode=AD_END;page=0;Award(17,"The source opens.");}
      break;
    default:Act(n,0);
  }
}

U0 PuzzleTest()
{
  Bool ok=FALSE;I64 i;
  switch (puzzle) {
    case 0:ok=journey.circuit[0] && !journey.circuit[1] && journey.circuit[2];
	break;
    case 1:ok=journey.ticket[0]==3 && journey.ticket[1]==1;break;
    case 2:ok=journey.axis[0]==2 && journey.axis[1]==1 && journey.axis[2]==3;
	break;
    case 3:ok=journey.order[0]==2 && journey.order[1]==0 &&
	journey.order[2]==3 && journey.order[3]==1;break;
    case 4:ok=journey.notes[0]==0 && journey.notes[1]==2 &&
	journey.notes[2]==4 && journey.notes[3]==0;break;
  }
  if (!ok) {Say(
	"The result disagrees with the drawing. You can keep adjusting.");
	return;}
  mode=AD_PLAY;
  switch (puzzle) {
    case 0:Award(2,
	"The lamp comes on. A square wave reaches the motor socket.");break;
    case 1:Bts(&journey.bag,11);Award(4,
	"Row three, seat one. The cutter delivers a clean proof.");break;
    case 2:Award(6,"X, Y and Z settle on their home marks.");break;
    case 3:Award(9,
	"J OS. LoseThos. SparrowOS. TempleOS. The dates now agree.");break;
    case 4:
      for (i=0;i<4;i++) Beep(note_pitch[journey.notes[i]]);
      Award(12,
	"The four notes ring out. A small speaker carries the melody.");break;
  }
}

I64 KnobCount()
{
  if (puzzle==1) return 2;
  if (puzzle<3) return 3;
  return 4;
}

U0 PuzzleTurn(I64 delta=1)
{
  switch (puzzle) {
    case 0:journey.circuit[knob]^=1;break;
    case 1:
      journey.ticket[1]=(journey.ticket[1]+delta+4)%4;
      if (!knob) journey.ticket[0]=(journey.ticket[0]+delta+4)%4;
      break;
    case 2:journey.axis[knob]=(journey.axis[knob]+delta+4)%4;break;
    case 3:journey.order[knob]=(journey.order[knob]+delta+4)%4;break;
    case 4:
      journey.notes[knob]=(journey.notes[knob]+delta+7)%7;
      Beep(note_pitch[journey.notes[knob]]);break;
  }
}

Bool Restore()
{
  I64 n,i;Bool ok;
  Journey *tmpj=FileRead("~/AfterDavis2.SAV",&n);
  if (!tmpj) return FALSE;
  ok=n==sizeof(Journey) && tmpj->stamp=='ADVIS2';
  if (ok) ok=0<=tmpj->room<AD_ROOMS && 8<=tmpj->x<=311 &&
	AdWalkable(tmpj->room,tmpj->x,tmpj->y) && 0<=tmpj->face<4 &&
	0<=tmpj->bag<1<<AD_ITEMS && 0<=tmpj->done<1<<18 &&
	0<=tmpj->secrets<64 && 0<=tmpj->visited<1<<AD_ROOMS;
  if (ok)
    for (i=0;i<4;i++) {
      if (!(0<=tmpj->order[i]<4) || !(0<=tmpj->notes[i]<7)) ok=FALSE;
      if (i<3 && (!(0<=tmpj->axis[i]<4) || !(0<=tmpj->circuit[i]<2))) ok=FALSE;
      if (i<2 && !(0<=tmpj->ticket[i]<4)) ok=FALSE;
    }
  if (ok) {
    MemCpy(&journey,tmpj,n);mode=AD_PLAY;
    walk_x=0;walk_y=0;has_target=FALSE;pending_object=-1;
    walk_count=0;walk_pos=-1;walk_exit=-1;
    *command=0;Say("Bookmark restored.");
  }
  Free(tmpj);return ok;
}
