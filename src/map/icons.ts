import {
  Anchor, Axe, Beer, Bone, BookOpen, Bridge, Castle, Church, CircleHelp, Coins, Cross, Crown,
  Dices, DoorOpen, Eye, Feather, Fish, Flag, Flame, Footprints, Gem, Ghost, Hammer, Hourglass,
  House, Key, Landmark, Lock, Moon, Mountain, MountainSnow, Pickaxe, Scroll, Shield, Ship, Skull,
  Sparkles, Star, Store, Sun, Swords, Tent, TreePine, Trees, TriangleAlert, User, Users,
  WandSparkles, Waves, Wheat,
} from "lucide-static";

/** Icon-Set für Marker (Lucide, ISC-Lizenz, offline mitgebündelt). "pin" = Stecknadel ohne Symbol. */
export interface IconDef {
  id: string;
  label: string;
  svg: string | null;
}

export const ICONS: IconDef[] = [
  { id: "pin", label: "Stecknadel", svg: null },
  { id: "castle", label: "Burg", svg: Castle },
  { id: "house", label: "Haus / Dorf", svg: House },
  { id: "landmark", label: "Tempel / Stadt", svg: Landmark },
  { id: "church", label: "Kirche", svg: Church },
  { id: "store", label: "Händler", svg: Store },
  { id: "beer", label: "Taverne", svg: Beer },
  { id: "hammer", label: "Schmiede", svg: Hammer },
  { id: "tent", label: "Lager", svg: Tent },
  { id: "flag", label: "Flagge", svg: Flag },
  { id: "shield", label: "Festung / Wache", svg: Shield },
  { id: "crown", label: "Herrscher", svg: Crown },
  { id: "swords", label: "Kampf", svg: Swords },
  { id: "axe", label: "Axt", svg: Axe },
  { id: "skull", label: "Gefahr / Tod", svg: Skull },
  { id: "bone", label: "Knochen", svg: Bone },
  { id: "ghost", label: "Spuk", svg: Ghost },
  { id: "cross", label: "Grab", svg: Cross },
  { id: "warning", label: "Warnung", svg: TriangleAlert },
  { id: "question", label: "Unbekannt", svg: CircleHelp },
  { id: "mountain", label: "Berg", svg: Mountain },
  { id: "mountain-snow", label: "Gipfel", svg: MountainSnow },
  { id: "tree", label: "Baum", svg: TreePine },
  { id: "forest", label: "Wald", svg: Trees },
  { id: "waves", label: "Wasser", svg: Waves },
  { id: "fish", label: "Fischerei", svg: Fish },
  { id: "anchor", label: "Hafen", svg: Anchor },
  { id: "ship", label: "Schiff", svg: Ship },
  { id: "bridge", label: "Brücke", svg: Bridge },
  { id: "wheat", label: "Feld / Hof", svg: Wheat },
  { id: "pickaxe", label: "Mine", svg: Pickaxe },
  { id: "door", label: "Eingang / Dungeon", svg: DoorOpen },
  { id: "key", label: "Schlüssel", svg: Key },
  { id: "lock", label: "Verschlossen", svg: Lock },
  { id: "gem", label: "Schatz", svg: Gem },
  { id: "coins", label: "Gold", svg: Coins },
  { id: "scroll", label: "Schriftrolle", svg: Scroll },
  { id: "book", label: "Wissen", svg: BookOpen },
  { id: "feather", label: "Feder", svg: Feather },
  { id: "magic", label: "Magie", svg: WandSparkles },
  { id: "sparkles", label: "Besonderes", svg: Sparkles },
  { id: "flame", label: "Feuer", svg: Flame },
  { id: "eye", label: "Beobachtung", svg: Eye },
  { id: "moon", label: "Mond", svg: Moon },
  { id: "sun", label: "Sonne", svg: Sun },
  { id: "star", label: "Stern", svg: Star },
  { id: "hourglass", label: "Zeit", svg: Hourglass },
  { id: "dice", label: "Zufall", svg: Dices },
  { id: "footprints", label: "Spuren", svg: Footprints },
  { id: "user", label: "Person", svg: User },
  { id: "users", label: "Gruppe", svg: Users },
];

const byId = new Map(ICONS.map((i) => [i.id, i]));

export function getIcon(id: string): IconDef {
  return byId.get(id) ?? ICONS[0];
}
