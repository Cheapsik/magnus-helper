import { lazy, Suspense, useState, type ReactNode } from "react";
import { DndContext, DragOverlay, closestCenter } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "sonner";
import { Bell, ChevronDown, Dices, Plus, Shield, Sword, Trash2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NumberInput } from "@/components/ui/number-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { confirmDialog } from "@/components/ui/dialogs";
import { MarkdownView } from "@/components/editor/MarkdownView";
import { MonthGrid } from "@/components/calendar/MonthGrid";
import { DragHandle, dragAnnouncements, dragInstructions, dropAnimation, dropSlotClass, sortTransition, useDragSensors } from "@/components/dnd/sortable";
import { FileDropZone } from "@/components/media/FileDropZone";
import { ZoomableImage } from "@/components/media/ZoomableImage";
import { realCalendar, type CalendarDate, type CalendarEvent } from "@/lib/campaignCalendar";
import { announce } from "@/lib/announce";
import { undoToast } from "@/lib/undo";
import { cn } from "@/lib/utils";

const RichTextEditor = lazy(() => import("@/components/editor/RichTextEditor"));

/**
 * Dev-only catalogue of Magnus UI: every block renders the production component, with local
 * sample data only (nothing here writes storage). Routes: /ui in the app, /dev/ui without signing in
 * (the visual regression tests in e2e/ photograph it).
 */
export default function UiShowcasePage() {
  const [kind, setKind] = useState<"hero" | "npc" | "monster">("hero");
  const [source, setSource] = useState<"card" | "manual">("card");
  const [mod, setMod] = useState(0);
  const [mode, setMode] = useState("normal");

  return (
    <div className="space-y-14 pb-16">
      <Block title="Typografia">
        <div className="space-y-3">
          <p className="font-display text-[length:--fs-title] font-semibold leading-none">Testy i rzuty</p>
          <h2 className="text-[length:--fs-section]">Nagłówek sekcji — Alegreya</h2>
          <p className="field-label">Etykieta pola — mosiądz</p>
          <p className="max-w-[65ch] text-[length:--fs-base]">
            Tekst roboczy w Alegreya Sans. Zażółć gęślą jaźń — polskie znaki, cyfry 0123456789 i ligatury fi, fl. Czytany z odległości
            ręki w półmroku, przy świecy.
          </p>
          <p className="text-[length:--fs-meta] text-muted-foreground">Meta, opis pomocniczy, podpowiedź pod polem.</p>
          <p className="font-serif text-[calc(var(--fs-sm)*1.12)]">Alegreya — główne akcje: Rzuć, Utwórz, Rozpocznij</p>
          <p className="nav-heading">Kapitaliki grupy</p>
        </div>
      </Block>

      <Block title="Materiały">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Swatch className="border border-border" label="Blackened Paper" note="tło aplikacji" />
          <Swatch className="surface-standard" label="Standard" note="karty, panele" />
          <Swatch className="surface-elevated" label="Elevated" note="menu, dialogi" />
          <Swatch className="surface-recessed" label="Recessed" note="pola, tory" />
          <Swatch className="surface-interactive" label="Interactive" note="akcja, wybór" />
          <Swatch className="surface-narrative" label="Narrative" note="dokumenty, wynik" />
          <div className="flex flex-col justify-center gap-3 rounded-[--radius] p-4">
            <div className="decoration-divider">
              <svg viewBox="0 0 10 10" aria-hidden><path d="M5 0 10 5 5 10 0 5z" fill="currentColor" /></svg>
            </div>
            <p className="text-center text-[length:--fs-meta] text-muted-foreground">Antique Brass — linia ozdobna</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {["background", "card", "popover", "rim-quiet", "rim", "rim-strong", "primary", "highlight", "interactive", "interactive-hover", "foreground", "secondary-foreground", "muted-foreground", "success", "warning", "destructive-ink", "info"].map((t) => (
            <div key={t} className="w-28 text-[length:--fs-meta]">
              <div className="h-10 rounded-[3px] border border-border" style={{ background: `hsl(var(--${t}))` }} />
              <div className="mt-1 font-data text-xs text-muted-foreground">--{t}</div>
            </div>
          ))}
        </div>
      </Block>

      <Block title="Przyciski">
        <Row label="Warianty">
          <Button>
            <Dices /> Rzuć
          </Button>
          <Button variant="chosen">Wybrany</Button>
          <Button variant="secondary">
            <Plus /> Dodaj kartę
          </Button>
          <Button variant="outline">Przeciętny (12)</Button>
          <Button variant="ghost">Wyczyść</Button>
          <Button variant="destructive">
            <Trash2 /> Usuń
          </Button>
          <Button variant="link">Edytuj rodzaje testów</Button>
        </Row>
        <Row label="Rozmiary">
          <Button size="lg" className="min-w-44">
            <Dices /> Rzuć
          </Button>
          <Button>Domyślny</Button>
          <Button size="sm">Mały</Button>
          <Button size="icon" variant="secondary" aria-label="Tarcza">
            <Shield />
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label="Powiadomienia">
            <Bell />
          </Button>
        </Row>
        <Row label="Wyłączone">
          <Button disabled>Rzuć</Button>
          <Button variant="secondary" disabled>
            Dodaj
          </Button>
          <Button variant="outline" disabled>
            Trudny (16)
          </Button>
        </Row>
      </Block>

      <Block title="Pola">
        <div className="grid max-w-4xl gap-5 sm:grid-cols-2">
          <Field label="Nazwa">
            <Input placeholder="np. Strażnik bramy" />
          </Field>
          <Field label="Nieprawidłowe">
            <Input aria-invalid defaultValue="abc" />
          </Field>
          <Field label="Wyłączone">
            <Input disabled defaultValue="Brak kart" />
          </Field>
          <Field label="Wybór">
            <Select defaultValue="sila">
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sila">Siła</SelectItem>
                <SelectItem value="zrecznosc">Zręczność</SelectItem>
                <SelectItem value="wola">Siła woli</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Liczba z krokami">
            <NumberInput value={mod} onChange={setMod} stepperLabel="modyfikator" className="h-12 text-lg" />
          </Field>
          <Field label="Liczba">
            <NumberInput value={mod} onChange={setMod} />
          </Field>
          <Field label="Opis" className="sm:col-span-2">
            <Textarea placeholder="Co widzą bohaterowie…" />
          </Field>
        </div>
      </Block>

      <Block title="Wybór">
        <Row label="Segmenty">
          <SegmentedControl
            aria-label="Typ karty"
            value={kind}
            onValueChange={setKind}
            options={[
              { value: "hero", label: "Bohater", icon: User },
              { value: "npc", label: "NPC" },
              { value: "monster", label: "Potwór", icon: Sword },
            ]}
          />
          <SegmentedControl
            size="sm"
            aria-label="Źródło"
            value={source}
            onValueChange={setSource}
            options={[
              { value: "card", label: "Z karty" },
              { value: "manual", label: "Wpisz ręcznie" },
            ]}
          />
        </Row>
        <Row label="Pola wyboru">
          <label className="flex items-center gap-2">
            <Checkbox defaultChecked /> Ukryty dla graczy
          </label>
          <label className="flex items-center gap-2">
            <Checkbox /> Zapisz w Kronice
          </label>
          <label className="flex items-center gap-2">
            <Checkbox disabled /> Wyłączone
          </label>
          <label className="flex items-center gap-2">
            <Switch defaultChecked /> Dźwięk
          </label>
          <label className="flex items-center gap-2">
            <Switch /> Mgła wojny
          </label>
        </Row>
        <Row label="Radio">
          <RadioGroup value={mode} onValueChange={setMode} className="flex gap-6">
            {[
              ["normal", "Normalny"],
              ["adv", "Przewaga"],
              ["dis", "Utrudnienie"],
            ].map(([v, l]) => (
              <label key={v} className="flex items-center gap-2">
                <RadioGroupItem value={v} /> {l}
              </label>
            ))}
          </RadioGroup>
        </Row>
        <Row label="Suwak i postęp">
          <Slider defaultValue={[40]} max={100} className="w-64" aria-label="Głośność" />
          <Progress value={42} className="w-64" />
        </Row>
      </Block>

      <Block title="Zakładki i plakietki">
        <Tabs defaultValue="a">
          <TabsList>
            <TabsTrigger value="a">Przegląd</TabsTrigger>
            <TabsTrigger value="b">Notatki</TabsTrigger>
            <TabsTrigger value="c">Oś czasu</TabsTrigger>
          </TabsList>
          <TabsContent value="a" className="pt-3 text-muted-foreground">
            Treść zakładki „Przegląd”.
          </TabsContent>
          <TabsContent value="b" className="pt-3 text-muted-foreground">
            Treść zakładki „Notatki”.
          </TabsContent>
          <TabsContent value="c" className="pt-3 text-muted-foreground">
            Treść zakładki „Oś czasu”.
          </TabsContent>
        </Tabs>
        <Row label="Plakietki">
          <Badge>Szkic</Badge>
          <Badge variant="secondary">7 / 16</Badge>
          <Badge variant="outline">Sojusznik</Badge>
          <Badge variant="destructive">Wróg</Badge>
        </Row>
      </Block>

      <Block title="Powierzchnie">
        <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Plan sesji</CardTitle>
              <CardDescription>Karta na desce z węgla drzewnego.</CardDescription>
            </CardHeader>
            <CardContent className="text-[length:--fs-sm] text-secondary-foreground">
              Bohaterowie docierają do miasta. Napięcie narasta po serii zaginięć.
            </CardContent>
          </Card>
          <div className="surface-narrative rounded-[--radius] p-6 text-center">
            <p className="text-[length:--fs-meta] uppercase tracking-[0.14em]">Wynik testu</p>
            <p className="font-display text-6xl font-semibold leading-none">17</p>
            <p className="mt-1 font-display text-xl">Sukces</p>
          </div>
        </div>
        <Alert>
          <Shield className="h-4 w-4" />
          <AlertTitle>Wskazówka</AlertTitle>
          <AlertDescription>Rodzaje testów zdefiniujesz w Systemie kampanii.</AlertDescription>
        </Alert>
        <Alert variant="destructive">
          <Trash2 className="h-4 w-4" />
          <AlertTitle>Nie udało się zapisać</AlertTitle>
          <AlertDescription>Zmiany są na tym urządzeniu i pójdą do chmury, gdy wróci połączenie.</AlertDescription>
        </Alert>
      </Block>

      <Block title="Nakładki">
        <Row label="">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary">Otwórz dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nowa karta</DialogTitle>
                <DialogDescription>Karta trafi do aktywnej kampanii.</DialogDescription>
              </DialogHeader>
              <Input placeholder="Imię" />
              <DialogFooter>
                <Button variant="outline">Anuluj</Button>
                <Button>Utwórz</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Button variant="outline" onClick={() => void confirmDialog("Usunąć kartę?", { description: "Tej operacji nie da się cofnąć.", destructive: true, confirmLabel: "Usuń" })}>
            Potwierdzenie
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                Menu <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Karta</DropdownMenuLabel>
              <DropdownMenuItem>Edytuj</DropdownMenuItem>
              <DropdownMenuItem>Duplikuj</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive-ink">Usuń</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost">Podpowiedź</Button>
            </TooltipTrigger>
            <TooltipContent>Przytrzymaj Shift, by rzucić dwa razy</TooltipContent>
          </Tooltip>
          <Button variant="ghost" onClick={() => toast("Zapisano w Kronice")}>
            Toast
          </Button>
        </Row>
      </Block>


      <Block title="Ruch">
        <Row label="Tokeny (index.css)">
          {["--dur-fast", "--dur", "--dur-medium", "--dur-slow"].map((t) => (
            <code key={t} className="font-data text-[length:--fs-meta] text-muted-foreground">
              {t}
            </code>
          ))}
          <span className="text-[length:--fs-meta] text-muted-foreground">przy „ogranicz ruch” w systemie wszystkie spadają do ~0 ms</span>
        </Row>
        <Tabs defaultValue="a">
          <TabsList>
            <TabsTrigger value="a">Krótka</TabsTrigger>
            <TabsTrigger value="b">Bardzo długa nazwa zakładki z kilkoma słowami</TabsTrigger>
            <TabsTrigger value="c">Trzecia</TabsTrigger>
            <TabsTrigger value="d" disabled>
              Wyłączona
            </TabsTrigger>
          </TabsList>
          <TabsContent value="a" className="pt-3 text-muted-foreground">Wskaźnik przesuwa się do wybranej zakładki.</TabsContent>
          <TabsContent value="b" className="pt-3 text-muted-foreground">I zmienia szerokość razem z nią.</TabsContent>
          <TabsContent value="c" className="pt-3 text-muted-foreground">Treść odsłania się krótko, bez opóźniania.</TabsContent>
        </Tabs>
        <div className="grid max-w-4xl gap-6 sm:grid-cols-2">
          <Accordion type="single" collapsible>
            <AccordionItem value="1">
              <AccordionTrigger>Szczegóły postaci</AccordionTrigger>
              <AccordionContent>Wysokość, przezroczystość i strzałka zmieniają się razem.</AccordionContent>
            </AccordionItem>
            <AccordionItem value="2">
              <AccordionTrigger>Ekwipunek</AccordionTrigger>
              <AccordionContent>
                <Input placeholder="Pole przy krawędzi: obwódka fokusu nie jest ucinana" />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
          <div className="space-y-4">
            <Collapsible>
              <CollapsibleTrigger className="field-label">Sekcja zwijana ▾</CollapsibleTrigger>
              <CollapsibleContent className="pt-1.5">
                <Input placeholder="Ucinana tylko w trakcie ruchu" />
              </CollapsibleContent>
            </Collapsible>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline">Popover</Button>
              </PopoverTrigger>
              <PopoverContent>Wyrasta z przycisku, od strony, po której się otworzył.</PopoverContent>
            </Popover>
          </div>
        </div>
      </Block>

      <Block title="Tabela">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Postać</TableHead>
              <TableHead>Inicjatywa</TableHead>
              <TableHead>PŻ</TableHead>
              <TableHead>Stan</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {[
              ["Strażnik bramy", 14, "12 / 16", "Krwawi"],
              ["Kupiec", 9, "8 / 8", "—"],
              ["Wilk", 17, "3 / 11", "Powalony"],
            ].map(([n, i, hp, s]) => (
              <TableRow key={String(n)}>
                <TableCell className="font-sans text-[length:--fs-sm]">{n}</TableCell>
                <TableCell>{i}</TableCell>
                <TableCell>{hp}</TableCell>
                <TableCell>{s}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Block>

      <Block title="Edytor i widok Markdown">
        <MarkdownBlock />
      </Block>

      <Block title="Kalendarz">
        <CalendarBlock />
      </Block>

      <Block title="Kolejność">
        <SortableBlock />
      </Block>

      <Block title="Media">
        <MediaBlock />
      </Block>

      <Block title="Informacja zwrotna">
        <FeedbackBlock />
      </Block>
    </div>
  );
}

const SAMPLE_MARKDOWN = [
  "## List od kapitana",
  "",
  "Spotkajmy się **o świcie** przy *starym młynie*. Nie zabieraj ~~straży~~ nikogo.",
  "",
  "- latarnia",
  "- lina",
  "",
  "- [x] przeczytany",
  "- [ ] odpisany",
  "",
  "> Kto pyta o drogę, ten błądzi rzadziej.",
  "",
  "Pozdrów ode mnie @[npc:showcase:Kapitan straży].",
].join("\n");

function MarkdownBlock() {
  const [text, setText] = useState(SAMPLE_MARKDOWN);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Field label="Edytor (zapis w Markdown)">
        <Suspense fallback={<div className="field h-64" aria-busy />}>
          <RichTextEditor value={text} onChange={setText} aria-label="Przykładowy tekst" placeholder="Treść… (@ wzmianka)" />
        </Suspense>
      </Field>
      <Field label="Widok tylko do odczytu">
        <div className="surface-recessed rounded-[--radius] px-4 py-3">
          <MarkdownView markdown={text} />
        </div>
      </Field>
    </div>
  );
}

const CALENDAR = realCalendar(2026);
const CALENDAR_EVENTS: CalendarEvent[] = [
  { id: "e1", title: "Jarmark", date: { year: 2026, month: 0, day: 15 }, description: "", yearly: false },
  { id: "e2", title: "Święto plonów", date: { year: 2026, month: 0, day: 24 }, description: "", yearly: true },
];

function CalendarBlock() {
  const [view, setView] = useState({ year: 2026, month: 0 });
  const [selected, setSelected] = useState<CalendarDate>({ year: 2026, month: 0, day: 11 });
  return (
    <div className="max-w-2xl space-y-2">
      <MonthGrid definition={CALENDAR} events={CALENDAR_EVENTS} today={10} view={view} selected={selected} onView={setView} onSelect={setSelected} />
      <p className="text-[length:--fs-meta] text-muted-foreground">Jeden przystanek Tab; strzałki, Home/End, PageUp/PageDown, Enter wybiera.</p>
    </div>
  );
}

function SortableBlock() {
  const [items, setItems] = useState(["Barka bez załogi", "Przesłuchanie przewoźnika", "Pościg po dachach", "Ucieczka kanałami"]);
  const [dragged, setDragged] = useState<string | null>(null);
  const sensors = useDragSensors();
  return (
    <div className="max-w-md space-y-2">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        accessibility={{
          announcements: dragAnnouncements((id) => `scena „${id}”`, (id) => `miejsce ${items.indexOf(String(id)) + 1}`),
          screenReaderInstructions: dragInstructions,
        }}
        onDragStart={({ active }) => setDragged(String(active.id))}
        onDragCancel={() => setDragged(null)}
        onDragEnd={({ active, over }) => {
          setDragged(null);
          const from = items.indexOf(String(active.id));
          const to = over ? items.indexOf(String(over.id)) : -1;
          if (to >= 0 && from !== to) setItems((list) => arrayMove(list, from, to));
        }}
      >
        <SortableContext items={items} strategy={verticalListSortingStrategy}>
          {items.map((item) => <SortableRow key={item} id={item} />)}
        </SortableContext>
        <DragOverlay dropAnimation={dropAnimation()}>
          {dragged && <div className="surface-elevated flex h-[--h-control] items-center rounded-[--radius] px-3 text-sm shadow-lg">{dragged}</div>}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

function SortableRow({ id }: { id: string }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, transition: sortTransition() });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("surface-raised flex h-[--h-control] items-center gap-2 rounded-[--radius] px-1 text-sm", isDragging && dropSlotClass)}
    >
      <DragHandle ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={`Przenieś: ${id}`} />
      <span className="truncate">{id}</span>
    </div>
  );
}

// A made-up plan of three rooms, so the zoom has something to show without loading a file.
const SAMPLE_MAP =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">' +
      '<rect width="800" height="500" fill="#d8c8a4"/>' +
      '<g fill="none" stroke="#4a3a28" stroke-width="6"><rect x="60" y="60" width="260" height="180"/><rect x="380" y="60" width="360" height="380"/><rect x="60" y="300" width="260" height="140"/>' +
      '<path d="M320 150 H380 M190 240 V300"/></g>' +
      '<g fill="#4a3a28" font-family="serif" font-size="28"><text x="120" y="160">Sień</text><text x="500" y="260">Krypta</text><text x="110" y="380">Kaplica</text></g>' +
      "</svg>",
  );

function MediaBlock() {
  const [file, setFile] = useState<string | null>(null);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Field label="Strefa wgrywania (kliknij, upuść lub wklej)">
        <FileDropZone
          accept="image/jpeg,image/png,image/webp"
          formats="JPG, PNG, WebP"
          onFile={(f) => setFile(f.name)}
          className="flex h-64 w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed border-input px-3 py-3 text-sm text-muted-foreground transition-colors duration-fast hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring data-[dragging]:border-ring data-[dragging]:text-foreground"
        >
          {(dragging) => (dragging ? "Upuść obraz tutaj" : file ? `Wybrano: ${file}` : "Przeciągnij obraz, wklej go lub kliknij, aby wybrać (JPG, PNG, WebP)")}
        </FileDropZone>
      </Field>
      <Field label="Przybliżanie (kółko, przeciąganie, 0 dopasowuje)">
        <div className="h-64 overflow-hidden rounded-[--radius] bg-black">
          <ZoomableImage src={SAMPLE_MAP} alt="Przykładowy plan trzech komnat" className="h-full w-full" />
        </div>
      </Field>
    </div>
  );
}

function FeedbackBlock() {
  return (
    <div className="space-y-4">
      <Row label="Cofnij zamiast pytania">
        <Button variant="outline" onClick={() => undoToast("Usunięto: Strażnik bramy", () => toast("Przywrócono: Strażnik bramy"))}>
          <Trash2 /> Usuń uczestnika
        </Button>
      </Row>
      <Row label="Ogłoszenie dla czytnika ekranu (niewidoczne)">
        <Button variant="outline" onClick={() => announce("Runda 2, tura: Wilk")}>
          <Bell /> Ogłoś zmianę tury
        </Button>
        <span className="text-[length:--fs-meta] text-muted-foreground">Czytnik przeczyta „Runda 2, tura: Wilk” bez przenoszenia fokusu.</span>
      </Row>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-5">
      <h2 className="text-[length:--fs-section]">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      {label && <p className="nav-heading">{label}</p>}
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

function Field({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <Label className="field-label mb-1.5 block">{label}</Label>
      {children}
    </div>
  );
}

function Swatch({ className, label, note }: { className: string; label: string; note: string }) {
  return (
    <div className={`flex h-28 flex-col justify-end rounded-[--radius] p-4 ${className}`}>
      <div className="font-display text-xl font-semibold">{label}</div>
      <div className="text-[length:--fs-meta] opacity-80">{note}</div>
    </div>
  );
}
