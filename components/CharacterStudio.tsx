"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useStudioStore } from "@/store/useStudioStore";
import { Character } from "@/types/studio";
import { getAssetUrl } from "@/lib/api";
import { ThreeCharacterCanvas, ThreeCharacterCanvasHandle } from "@/components/ThreeCharacterCanvas";
import {
  Sparkles,
  Lock,
  Plus,
  Trash2,
  Check,
  ShieldCheck,
  Palette,
  ArrowRight,
  Smile,
  Glasses,
  Shirt,
  Wand2,
  Dices,
  Users,
  Eye,
  Scissors,
  Mic,
  UserPlus,
  Copy,
  User,
  SmilePlus,
  MoveHorizontal,
  Pencil,
  SlidersHorizontal,
  Search,
  RotateCcw,
  Upload,
} from "lucide-react";

const SKIN_TONES = [
  "#FDE2C8",
  "#FCD5B5",
  "#FFE4D6",
  "#E8B48A",
  "#C68642",
  "#8D5524",
  "#E2E8F0",
  "#EF4444",
  "#F59E0B",
  "#A7F3D0",
];

const SKIN_TONE_LABELS: Record<string, string> = {
  "#FDE2C8": "Peach",
  "#FCD5B5": "Fair",
  "#FFE4D6": "Ivory",
  "#E8B48A": "Warm",
  "#C68642": "Tan",
  "#8D5524": "Deep",
  "#E2E8F0": "Porcelain",
  "#EF4444": "Fantasy Red",
  "#F59E0B": "Golden",
  "#A7F3D0": "Mint",
};

const HAIR_COLORS = [
  { label: "Chestnut", value: "Chestnut Brown", hex: "#7A4428" },
  { label: "Blonde", value: "Sunburst Blonde", hex: "#FACC15" },
  { label: "Jet Black", value: "Black", hex: "#1E293B" },
  { label: "Violet", value: "Neon Violet", hex: "#A855F7" },
  { label: "Ginger", value: "Ginger", hex: "#EA580C" },
  { label: "Mint", value: "Mint Green", hex: "#6EE7B7" },
  { label: "Ruby", value: "Ruby Red", hex: "#E11D48" },
  { label: "Snow", value: "Snow White", hex: "#F1F5F9" },
];

const EYE_COLORS = [
  { label: "Sapphire", value: "Sapphire Blue", hex: "#2563EB" },
  { label: "Emerald", value: "Emerald Green", hex: "#10B981" },
  { label: "Amber", value: "Warm Amber", hex: "#F59E0B" },
  { label: "Indigo", value: "Deep Indigo", hex: "#4F46E5" },
  { label: "Cyan", value: "Cyan Glow", hex: "#06B6D4" },
  { label: "Hazel", value: "Hazel", hex: "#A1763E" },
  { label: "Rose", value: "Rose Pink", hex: "#EC4899" },
];

const MODEL_TYPES = [
  // ── Animal Kingdom 35 Dedicated Rigs ──
  { id: "lion_cub", label: "Little Lion", tag: "Golden Mane Cub", emoji: "🦁" },
  { id: "bunny", label: "Funny Rabbit", tag: "Fluffy White Bunny", emoji: "🐰" },
  { id: "baby_elephant", label: "Baby Elephant", tag: "Trunk & Fan Ears", emoji: "🐘" },
  { id: "smart_fox", label: "Smart Fox", tag: "Clever Orange Fox", emoji: "🦊" },
  { id: "little_panda", label: "Little Panda", tag: "Black & White Panda", emoji: "🐼" },
  { id: "baby_dinosaur", label: "Baby Dinosaur", tag: "Green Little Dino", emoji: "🦖" },
  { id: "naughty_monkey", label: "Naughty Monkey", tag: "Playful Brown Monkey", emoji: "🐒" },
  { id: "cute_bear", label: "Cute Bear", tag: "Brown Teddy Bear", emoji: "🐻" },
  { id: "baby_tiger", label: "Baby Tiger", tag: "Orange Striped Tiger", emoji: "🐯" },
  { id: "magical_dragon", label: "Magical Dragon", tag: "Winged Baby Dragon", emoji: "🐲" },
  { id: "little_giraffe", label: "Little Giraffe", tag: "Long Neck & Spots", emoji: "🦒" },
  { id: "baby_zebra", label: "Baby Zebra", tag: "Striated Zebra", emoji: "🦓" },
  { id: "funny_hippo", label: "Funny Hippo", tag: "Chubby Purple Hippo", emoji: "🦛" },
  { id: "cute_squirrel", label: "Cute Squirrel", tag: "Giant Bushy Tail", emoji: "🐿️" },
  { id: "baby_deer", label: "Baby Deer", tag: "Spotted Fawn", emoji: "🦌" },
  { id: "little_wolf", label: "Little Wolf", tag: "Grey Fluffy Wolf", emoji: "🐺" },
  { id: "baby_penguin", label: "Baby Penguin", tag: "Cute Waddling Penguin", emoji: "🐧" },
  { id: "funny_duckling", label: "Funny Duckling", tag: "Yellow Baby Duck", emoji: "🦆" },
  { id: "little_koala", label: "Little Koala", tag: "Fluffy Grey Koala", emoji: "🐨" },
  { id: "baby_kangaroo", label: "Baby Kangaroo", tag: "Bouncy Joey Kangaroo", emoji: "🦘" },
  { id: "cute_hedgehog", label: "Cute Hedgehog", tag: "Spiky Little Hedgehog", emoji: "🦔" },
  { id: "little_turtle", label: "Little Turtle", tag: "Green Carved Turtle", emoji: "🐢" },
  { id: "baby_crocodile", label: "Baby Crocodile", tag: "Textured Snout Croc", emoji: "🐊" },
  { id: "funny_frog", label: "Funny Frog", tag: "Bulging Eyes Green Frog", emoji: "🐸" },
  { id: "magical_unicorn", label: "Magical Unicorn", tag: "Rainbow Spiral Horn", emoji: "🦄" },
  { id: "baby_owl", label: "Baby Owl", tag: "Wise Feathered Owl", emoji: "🦉" },
  { id: "little_raccoon", label: "Little Raccoon", tag: "Masked Bandit Raccoon", emoji: "🦝" },
  { id: "cute_sheep", label: "Cute Sheep", tag: "Cloud Wool Lamb", emoji: "🐑" },
  { id: "baby_goat", label: "Baby Goat", tag: "Playful Horned Goat", emoji: "🐐" },
  { id: "little_horse", label: "Little Horse", tag: "Galloping Brown Horse", emoji: "🐴" },
  { id: "baby_camel", label: "Baby Camel", tag: "Desert Dromedary Camel", emoji: "🐫" },
  { id: "funny_chicken", label: "Funny Chicken", tag: "Fluffy Yellow Chick", emoji: "🐥" },
  { id: "little_otter", label: "Little Otter", tag: "Playful River Otter", emoji: "🦦" },
  { id: "baby_seal", label: "Baby Seal", tag: "Chubby Polar Seal", emoji: "🦭" },
  { id: "rainbow_parrot", label: "Rainbow Parrot", tag: "Vibrant Crest Parrot", emoji: "🦜" },
  // ── Human & Stylized Heroes ──
  { id: "child_boy", label: "Disney Boy Hero", tag: "Classic Kid", emoji: "👦" },
  { id: "child_girl", label: "Disney Girl Hero", tag: "Expressive", emoji: "👧" },
  { id: "chibi_hero", label: "Chibi Cute Kid", tag: "Big Head", emoji: "🧸" },
  { id: "teen_hero", label: "Teen Adventurer", tag: "Athletic", emoji: "🏃" },
  { id: "princess", label: "Royal Princess", tag: "Gown & Tiara", emoji: "👑" },
  { id: "fairy", label: "Forest Fairy", tag: "Wings + Elf", emoji: "🧚" },
  { id: "wizard", label: "Young Wizard", tag: "Magic Robe", emoji: "🧙" },
  { id: "superhero", label: "Sky Superhero", tag: "Cape + Crest", emoji: "🦸" },
  { id: "astronaut", label: "Space Cadet", tag: "EVA Suit", emoji: "🚀" },
  { id: "robot", label: "Companion Robot", tag: "LED Visor", emoji: "🤖" },
  { id: "cat", label: "Cat Adventurer", tag: "Ears + Tail", emoji: "🐱" },
  { id: "professor", label: "Wise Professor", tag: "Scholar", emoji: "🎓" },
];

const FACE_SHAPES = [
  { id: "oval_hero", label: "Oval Hero", desc: "Balanced Disney jawline" },
  { id: "round_cute", label: "Round Cute", desc: "Soft Pixar kid cheeks" },
  { id: "heart_anime", label: "Heart Grace", desc: "Tapered chin & sweet brow" },
  { id: "square_strong", label: "Strong Jaw", desc: "Bold heroic chin" },
  { id: "chibi_sweet", label: "Chibi Puff", desc: "Extra adorable wide cheeks" },
  { id: "fox_clever", label: "Clever Cheek", desc: "Lively contoured cheekbones" },
];

const EYE_STYLES = [
  { id: "pixar_sparkle", label: "Pixar Sparkle", desc: "Big glossy dual-catchlight" },
  { id: "almond_grace", label: "Disney Princess", desc: "Curled lashes & almond curve" },
  { id: "hero_determined", label: "Heroic Gaze", desc: "Confident brow & focus" },
  { id: "wide_wonder", label: "Wide Wonder", desc: "Huge curious anime eyes" },
  { id: "starry_anime", label: "Starlight Eyes", desc: "Star-shaped iris sparkle" },
  { id: "cyber_visor", label: "Cyber LED Visor", desc: "Glowing futuristic visor" },
];

const HAIR_STYLES = [
  { id: "rapunzel_braid", label: "Rapunzel Magic Braid" },
  { id: "flynn_charm", label: "Flynn Charming Part" },
  { id: "spiky_hero", label: "Spiky Hero" },
  { id: "bob_cute", label: "Cute Bob + Bangs" },
  { id: "long_wavy", label: "Long Wavy Locks" },
  { id: "twin_tails", label: "Twin Tails" },
  { id: "ponytail", label: "High Ponytail" },
  { id: "royal_bun", label: "Royal Princess Bun" },
  { id: "curly_afro", label: "Curly Afro Puffs" },
  { id: "side_sweep", label: "Cool Side Sweep" },
  { id: "braids_twin", label: "Twin Braids" },
  { id: "mohawk_punk", label: "Punk Mohawk" },
  { id: "wizard_beard", label: "Elder Beard & Stache" },
  { id: "cat_ears_whiskers", label: "Feline Head" },
  { id: "dragon_horns", label: "Dragon Horns" },
  { id: "robot_antenna", label: "Cyber Antenna" },
];

const OUTFIT_STYLES = [
  { id: "adventurer_jacket", label: "Adventurer Jacket" },
  { id: "princess_dress", label: "Royal Ball Gown" },
  { id: "superhero_cape", label: "Superhero Cape & Crest" },
  { id: "space_astronaut", label: "Astronaut EVA Pack" },
  { id: "wizard_robe", label: "Starlight Wizard Robe" },
  { id: "sporty_hoodie", label: "Sporty Street Hoodie" },
  { id: "royal_tunic", label: "Knight / Royal Tunic" },
  { id: "detective_coat", label: "Detective Trench Coat" },
];

const ACCESSORY_TYPES = [
  { id: "aviator_goggles", label: "Aviator Goggles" },
  { id: "royal_crown", label: "Golden Crown / Tiara" },
  { id: "round_glasses", label: "Round Spectacles" },
  { id: "wizard_hat", label: "Wizard Pointed Hat" },
  { id: "cat_headphones", label: "Cat-Ear Headphones" },
  { id: "magic_wand", label: "Glowing Star Wand" },
  { id: "backpack", label: "Explorer Backpack" },
  { id: "hero_mask", label: "Hero Domino Mask" },
  { id: "halo_ring", label: "Glowing Halo" },
  { id: "bowtie", label: "Dapper Bowtie" },
  { id: "none", label: "No Extra Prop" },
];

const FACIAL_DETAILS = [
  { id: "rosy_cheeks", label: "Rosy Cheeks" },
  { id: "freckles", label: "Cute Freckles" },
  { id: "cheek_star", label: "Golden Cheek Star" },
  { id: "dimples", label: "Sweet Dimples" },
  { id: "blush_glow", label: "Anime Blush Glow" },
  { id: "whiskers", label: "Playful Whiskers" },
  { id: "bandaid", label: "Hero Cheek Bandaid" },
  { id: "none", label: "Clean Face" },
];

const EXPRESSIONS = [
  { id: "happy", label: "Happy Smile" },
  { id: "excited", label: "Super Excited" },
  { id: "curious", label: "Curious" },
  { id: "brave", label: "Brave Hero" },
  { id: "surprised", label: "Surprised" },
  { id: "laughing", label: "Big Laugh" },
  { id: "cool", label: "Cool Smirk" },
];

const QUICK_TEMPLATES: { label: string; gradient: string; emoji: string; patch: Partial<Character> }[] = [
  {
    label: "Disney Boy",
    gradient: "from-blue-500 to-cyan-500",
    emoji: "👦",
    patch: {
      body_type: "child_boy",
      face_shape: "oval_hero",
      eye_style: "hero_determined",
      hair_style: "spiky_hero",
      outfit_style: "adventurer_jacket",
      accessory_type: "aviator_goggles",
      facial_detail: "freckles",
      expression: "happy",
      primary_color: "#2563EB",
      secondary_color: "#F59E0B",
      skin_tone: "#FCD5B5",
    },
  },
  {
    label: "Disney Girl",
    gradient: "from-pink-500 to-rose-400",
    emoji: "👧",
    patch: {
      body_type: "child_girl",
      face_shape: "round_cute",
      eye_style: "pixar_sparkle",
      hair_style: "braids_twin",
      outfit_style: "sporty_hoodie",
      accessory_type: "round_glasses",
      facial_detail: "rosy_cheeks",
      expression: "happy",
      primary_color: "#F43F5E",
      secondary_color: "#38BDF8",
      skin_tone: "#F5C6A5",
    },
  },
  {
    label: "Princess",
    gradient: "from-purple-500 to-pink-500",
    emoji: "👑",
    patch: {
      body_type: "princess",
      face_shape: "heart_anime",
      eye_style: "almond_grace",
      hair_style: "rapunzel_braid",
      outfit_style: "princess_dress",
      accessory_type: "royal_crown",
      facial_detail: "blush_glow",
      expression: "happy",
      primary_color: "#9333EA",
      secondary_color: "#FACC15",
      hair_color: "Golden Blonde",
      skin_tone: "#FDE2C8",
    },
  },
  {
    label: "Fairy",
    gradient: "from-emerald-500 to-teal-400",
    emoji: "🧚",
    patch: {
      body_type: "fairy",
      face_shape: "heart_anime",
      eye_style: "starry_anime",
      hair_style: "twin_tails",
      outfit_style: "princess_dress",
      accessory_type: "magic_wand",
      facial_detail: "cheek_star",
      expression: "excited",
      primary_color: "#10B981",
      secondary_color: "#A855F7",
      hair_color: "Mint Green",
      skin_tone: "#FFE4D6",
    },
  },
  {
    label: "Superhero",
    gradient: "from-red-500 to-orange-400",
    emoji: "🦸",
    patch: {
      body_type: "superhero",
      face_shape: "square_strong",
      eye_style: "hero_determined",
      hair_style: "side_sweep",
      outfit_style: "superhero_cape",
      accessory_type: "hero_mask",
      facial_detail: "dimples",
      expression: "brave",
      primary_color: "#DC2626",
      secondary_color: "#FACC15",
      skin_tone: "#E8B48A",
    },
  },
  {
    label: "Cute Bunny",
    gradient: "from-violet-500 to-fuchsia-500",
    emoji: "🐰",
    patch: {
      body_type: "bunny",
      face_shape: "chibi_sweet",
      eye_style: "wide_wonder",
      hair_style: "bob_cute",
      outfit_style: "sporty_hoodie",
      accessory_type: "bowtie",
      facial_detail: "rosy_cheeks",
      expression: "laughing",
      primary_color: "#8B5CF6",
      secondary_color: "#F472B6",
      skin_tone: "#F8FAFC",
    },
  },
  {
    label: "Wizard",
    gradient: "from-indigo-600 to-purple-500",
    emoji: "🧙",
    patch: {
      body_type: "wizard",
      face_shape: "oval_hero",
      eye_style: "wide_wonder",
      hair_style: "curly_afro",
      outfit_style: "wizard_robe",
      accessory_type: "wizard_hat",
      facial_detail: "cheek_star",
      expression: "curious",
      primary_color: "#4F46E5",
      secondary_color: "#F59E0B",
      skin_tone: "#C68642",
    },
  },
];

type CustomizerTab = "model" | "face" | "hair" | "outfit" | "voice";
type RosterFilter = "all" | "animals" | "forest" | "kids" | "fairytale" | "creatures" | "custom";

const isAnimalCharacter = (c: Character) => {
  if (c.character_type === "animal") return true;
  const bt = (c.body_type || "").toLowerCase();
  const arch = (c.archetype || "").toLowerCase();
  const name = (c.name || "").toLowerCase();
  const species = (c.species || "").toLowerCase();
  const animalKeywords = [
    "lion", "rabbit", "bunny", "elephant", "fox", "panda", "dinosaur", "dino", "monkey", "bear",
    "tiger", "dragon", "giraffe", "zebra", "hippo", "squirrel", "deer", "fawn", "wolf", "penguin",
    "duck", "koala", "kangaroo", "hedgehog", "turtle", "crocodile", "frog", "unicorn", "owl",
    "raccoon", "sheep", "goat", "horse", "camel", "chicken", "otter", "seal", "parrot", "chameleon",
    "cat", "dog", "bird"
  ];
  return animalKeywords.some((k) => bt.includes(k) || arch.includes(k) || name.includes(k) || species.includes(k));
};

export const CharacterStudio: React.FC = () => {
  const {
    characters,
    activeCharacter,
    companionCharacter,
    setActiveCharacter,
    setCompanionCharacter,
    isCustomizing,
    setIsCustomizing,
    customCharacter,
    setCustomCharacter,
    setCustomCharacterModel,
    clearCustomCharacterModel,
    randomizeCustomCharacter,
    editCharacterInStudio,
    saveNewCharacter,
    removeCharacter,
    setActiveTab,
    voices,
  } = useStudioStore();

  const [saving, setSaving] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [builderTab, setBuilderTab] = useState<CustomizerTab>("model");
  const [previewEnv, setPreviewEnv] = useState<string>("sunny_park");
  const [rosterFilter, setRosterFilter] = useState<RosterFilter>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [hoveredTone, setHoveredTone] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const customPreviewRef = useRef<ThreeCharacterCanvasHandle | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleModelFileUpload = async (file: File) => {
    const ext = file.name.toLowerCase();
    if (!ext.endsWith(".glb") && !ext.endsWith(".gltf") && !ext.endsWith(".vrm")) {
      alert("Please upload a 3D model in .glb, .gltf, or .vrm format!");
      return;
    }
    await setCustomCharacterModel(file);
  };

  useEffect(() => {
    if (builderTab === "face") {
      customPreviewRef.current?.setFaceFocus();
    } else if (builderTab === "model" || builderTab === "outfit") {
      customPreviewRef.current?.setFrontView();
    }
  }, [builderTab]);

  useEffect(() => {
    if (!isCustomizing) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsCustomizing(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCustomizing, setIsCustomizing]);

  const animalsCount = characters.filter(isAnimalCharacter).length;

  const forestCount = characters.filter((c) =>
    ["char_benny_rabbit", "char_sammy_squirrel", "char_daisy_deer", "char_shelly_turtle", "char_narrator_owl"].includes(c.id) ||
    /\b(rabbit|bunny|squirrel|deer|turtle|owl)\b/i.test(c.archetype || "")
  ).length;

  const kidsCount = characters.filter((c) =>
    ["child_boy", "child_girl", "kid_boy", "kid_girl", "chibi_hero"].includes(c.body_type || "") ||
    /\b(kid|boy|girl|child)\b/i.test(c.archetype || "")
  ).length;

  const fairytaleCount = characters.filter((c) =>
    c.id.includes("rapunzel") ||
    c.id.includes("flynn") ||
    ["hero_boy", "hero_girl", "princess", "fairy", "teen_hero", "superhero", "astronaut", "wizard", "professor"].includes(
      c.body_type || ""
    )
  ).length;

  const creaturesCount = characters.filter((c) =>
    ["animal_cat", "cat", "dragon_pet", "dragon", "bunny", "robot", "horse", "chameleon", "squirrel", "deer", "turtle", "owl"].includes(c.body_type || "")
  ).length;

  const customCount = characters.filter((c) => c.id.startsWith("custom_")).length;

  const filteredCharacters = characters.filter((char) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const match =
        char.name.toLowerCase().includes(q) ||
        (char.archetype || "").toLowerCase().includes(q) ||
        (char.body_type || "").toLowerCase().includes(q) ||
        (char.outfit_description || "").toLowerCase().includes(q) ||
        (char.signature_accessory || "").toLowerCase().includes(q);
      if (!match) return false;
    }

    if (rosterFilter === "all") return true;
    if (rosterFilter === "animals") return isAnimalCharacter(char);
    if (rosterFilter === "custom") return char.id.startsWith("custom_");
    if (rosterFilter === "forest") {
      return (
        ["char_benny_rabbit", "char_sammy_squirrel", "char_daisy_deer", "char_shelly_turtle", "char_narrator_owl"].includes(char.id) ||
        /\b(rabbit|bunny|squirrel|deer|turtle|owl)\b/i.test(char.archetype || "")
      );
    }
    if (rosterFilter === "kids") {
      return (
        ["child_boy", "child_girl", "kid_boy", "kid_girl", "chibi_hero"].includes(char.body_type || "") ||
        /\b(kid|boy|girl|child)\b/i.test(char.archetype || "")
      );
    }
    if (rosterFilter === "fairytale") {
      return (
        char.id.includes("rapunzel") ||
        char.id.includes("flynn") ||
        ["hero_boy", "hero_girl", "princess", "fairy", "teen_hero", "superhero", "astronaut", "wizard", "professor"].includes(
          char.body_type || ""
        )
      );
    }
    if (rosterFilter === "creatures") {
      return ["animal_cat", "cat", "dragon_pet", "dragon", "bunny", "robot", "horse", "chameleon", "squirrel", "deer", "turtle", "owl"].includes(char.body_type || "");
    }
    return true;
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customCharacter.name?.trim()) return;
    setSaving(true);
    try {
      const snapshot = customPreviewRef.current?.captureSnapshot();
      await saveNewCharacter(snapshot);
    } catch (err: any) {
      alert(`Save failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Banner & Overview */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 border border-indigo-500/20 p-6 sm:p-8 shadow-2xl">
        <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-10 -top-10 w-56 h-56 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              Step 1 of 3 • Pick or Build Your 3D Cast
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Choose Your 3D Characters
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Pick a <strong>Main Hero</strong> (like Rapunzel or a 3D Kid) and optionally add a <strong>2nd Character</strong> (like Flynn Rider) so both walk, sit, sleep, play, and talk together. Then click <strong>Next: Write Story</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                setBuilderTab("model");
                setIsCustomizing(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700/80 transition-all hover:border-indigo-500/50"
            >
              <Plus className="w-4 h-4 text-cyan-400" /> Create Custom Character
            </button>
            <button
              onClick={() => setActiveTab("storyboard")}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow-lg shadow-indigo-600/30 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              Next: Write Story <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Active Hero + Companion Interactive 3D Stage */}
      {activeCharacter && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-5 rounded-2xl bg-slate-900/80 border border-emerald-500/30 shadow-xl">
          <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              {/* Hero Card */}
              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/70 border border-cyan-500/30">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 p-0.5 flex-shrink-0 shadow-md">
                  {activeCharacter.preview_image_url ? (
                    <img
                      src={getAssetUrl(activeCharacter.preview_image_url)}
                      alt={activeCharacter.name}
                      className="w-full h-full object-cover rounded-[10px]"
                    />
                  ) : (
                    <div className="w-full h-full bg-slate-900 rounded-[10px] flex items-center justify-center font-bold text-white">
                      {activeCharacter.name[0]}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 text-[9px] font-black uppercase rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                      Hero Star
                    </span>
                    <h3 className="font-black text-white text-base">{activeCharacter.name}</h3>
                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                      <Lock className="w-2.5 h-2.5" /> Rig Locked
                    </span>
                    {activeCharacter.is_custom_model && (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 flex items-center gap-1">
                        📦 Custom 3D Model
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-cyan-400 font-semibold mt-0.5">{activeCharacter.archetype}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                    {activeCharacter.face_shape || "oval_hero"} • {activeCharacter.eye_style || "pixar_sparkle"} • {activeCharacter.hair_style}
                  </p>
                </div>
                <button
                  onClick={() => editCharacterInStudio(activeCharacter, false)}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-600/30 hover:bg-indigo-600 border border-indigo-500/40 text-[11px] font-semibold text-slate-100 transition-colors flex items-center gap-1.5"
                  title="Edit & Customize this Hero in 3D Studio"
                >
                  <Pencil className="w-3 h-3 text-cyan-400" />
                  Edit Hero
                </button>
              </div>

              {/* Companion Co-Star Card */}
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-950/70 border border-purple-500/30">
                {companionCharacter ? (
                  <>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 p-0.5 flex-shrink-0">
                        {companionCharacter.preview_image_url ? (
                          <img
                            src={`${getAssetUrl(companionCharacter.preview_image_url)}?v=${companionCharacter.created_at || "1"}`}
                            alt={companionCharacter.name}
                            className="w-full h-full object-cover rounded-[10px]"
                          />
                        ) : (
                          <div className="w-full h-full bg-slate-900 rounded-[10px] flex items-center justify-center font-bold text-white">
                            {companionCharacter.name[0]}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 text-[9px] font-black uppercase rounded bg-purple-500/20 text-purple-300 border border-purple-500/40">
                            Co-Star (2nd Model)
                          </span>
                          <span className="font-bold text-white text-sm truncate">{companionCharacter.name}</span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate">
                          Walks &amp; talks with {activeCharacter.name} in Duo Scenarios!
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => editCharacterInStudio(companionCharacter, false)}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-indigo-600 text-[10px] font-semibold text-slate-300 hover:text-white transition-colors flex items-center gap-1"
                        title="Edit Co-Star in 3D Studio"
                      >
                        <Pencil className="w-3 h-3 text-purple-400" />
                        Edit
                      </button>
                      <button
                        onClick={() => setCompanionCharacter(null)}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-rose-600/80 text-[10px] font-semibold text-slate-300 hover:text-white transition-colors"
                      >
                        Solo Mode
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between w-full text-xs text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-purple-400" />
                      Solo Mode Active — Click <strong>&quot;+ Co-Star&quot;</strong> on any card below for 2-Model Dialogue!
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5 text-xs text-slate-300">
              <div className="font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> How to Preview Your 3D Characters
              </div>
              <p className="text-[11px] text-slate-400">
                Drag left or right on the 3D view to turn them around, switch between <strong>Full Body</strong> and <strong>Face Close-Up</strong>, or test animations like Walk, Sit, Sleep, and Slide.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            {/* Studio Preview Frame */}
            <div className="relative rounded-2xl overflow-hidden border border-indigo-500/30 bg-slate-950 shadow-2xl shadow-indigo-900/30">
              {/* Top label */}
              <div className="absolute top-2 left-3 z-10 flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-900/70 px-2 py-0.5 rounded-full backdrop-blur-sm border border-slate-700/50">
                  Studio Preview
                </span>
              </div>
              <ThreeCharacterCanvas
                character={activeCharacter}
                companionCharacter={companionCharacter}
                interaction={companionCharacter ? "face_to_face" : "solo"}
                action={companionCharacter ? "talk" : "wave"}
                companionAction="talk"
                heightClass="h-64 sm:h-72"
                showControls={true}
              />
              {/* Spin hint */}
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 text-[10px] text-slate-400 font-semibold bg-slate-900/70 px-3 py-1 rounded-full backdrop-blur-sm border border-slate-700/40">
                <MoveHorizontal className="w-3 h-3 text-cyan-400" />
                SPIN 360° — drag to rotate
              </div>
            </div>

            {/* Character Specifications */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mr-1">Specs:</span>
              {activeCharacter.archetype && (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  {activeCharacter.archetype}
                </span>
              )}
              {activeCharacter.body_type && (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  {activeCharacter.body_type.replace(/_/g, " ")}
                </span>
              )}
              {activeCharacter.voice_id && (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30 flex items-center gap-1">
                  <Mic className="w-2.5 h-2.5" />
                  {activeCharacter.voice_id.replace("en-US-", "").replace("Neural", "")}
                </span>
              )}
              {activeCharacter.primary_color && (
                <span className="w-5 h-5 rounded-full border-2 border-white/20 shadow-sm" style={{ backgroundColor: activeCharacter.primary_color }} title="Primary Color" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Character Archetype Grid */}
      <div>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              3D Character Roster ({filteredCharacters.length})
            </h3>
            <span className="text-xs text-slate-400">
              Total Library: <strong className="text-white">{characters.length}</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative min-w-[200px] sm:min-w-[240px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search characters by name, role..."
                className="w-full pl-8 pr-7 py-1.5 rounded-full bg-slate-900 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: `⭐ All Stars (${characters.length})` },
                  { id: "animals", label: `🦁 Animals & Birds (${animalsCount})` },
                  { id: "forest", label: `🐰 Benny & Friends (${forestCount})` },
                  { id: "kids", label: `👶 Kids (${kidsCount})` },
                  { id: "fairytale", label: `🏰 Fairy Tale (${fairytaleCount})` },
                  { id: "creatures", label: `🐾 Creatures (${creaturesCount})` },
                  { id: "custom", label: `✏️ Custom (${customCount})` },
                ] as { id: RosterFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRosterFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                    rosterFilter === tab.id
                      ? "bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow-md shadow-indigo-600/30"
                      : "bg-slate-900/80 text-slate-300 border border-slate-800 hover:border-indigo-500/50 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400 mb-4">
          Click any card to set <strong className="text-cyan-400">Hero Star</strong> • Click <strong className="text-purple-300">+ Co-Star</strong> for 2-Model Dialogue • Click <strong className="text-cyan-300"><Pencil className="w-3 h-3 inline pb-0.5" /> Edit</strong> to modify character specs in 3D.
        </p>

        {filteredCharacters.length === 0 ? (
          <div className="p-10 text-center bg-slate-900/50 rounded-2xl border border-slate-800 my-4">
            <Smile className="w-10 h-10 text-slate-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-300">No characters found matching your filter</p>
            <p className="text-xs text-slate-500 mt-1">Try resetting the filter tab or clear your search keyword.</p>
            <button
              type="button"
              onClick={() => { setRosterFilter("all"); setSearchQuery(""); }}
              className="mt-3 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors"
            >
              Show All {characters.length} Characters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredCharacters.map((char) => {
              const isSelected = activeCharacter?.id === char.id;
              const isCompanion = companionCharacter?.id === char.id;
              const isCustom = char.id.startsWith("custom_");

              return (
                <div
                  key={char.id}
                  onClick={() => setActiveCharacter(char)}
                  className={`group relative rounded-2xl border transition-all duration-300 cursor-pointer overflow-hidden flex flex-col justify-between ${
                    isSelected
                      ? "bg-slate-900/90 border-cyan-500 shadow-xl shadow-cyan-500/20 ring-2 ring-cyan-500/50 scale-[1.01]"
                      : isCompanion
                      ? "bg-slate-900/90 border-purple-500 shadow-xl shadow-purple-500/15 ring-2 ring-purple-500/40"
                      : "bg-slate-900/40 border-slate-800/80 hover:border-indigo-500/60 hover:bg-slate-900/70 hover:shadow-lg hover:shadow-indigo-900/20"
                  }`}
                >
                  {/* Character Thumbnail / Preview */}
                  <div className="relative w-full aspect-[4/3] bg-slate-950 overflow-hidden">
                    {char.preview_image_url ? (
                      <img
                        src={`${getAssetUrl(char.preview_image_url)}?v=${char.created_at || "1"}`}
                        alt={char.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-900 to-indigo-950 text-slate-500">
                        <Smile className="w-12 h-12 text-slate-700" />
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-80" />

                    {/* Badges overlay */}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-950/80 backdrop-blur-md text-slate-200 border border-slate-700/60">
                        {char.archetype}
                      </span>
                      {isCustom && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 backdrop-blur-md text-purple-300 border border-purple-500/40">
                          Custom
                        </span>
                      )}
                    </div>

                    {/* Selection indicator */}
                    {isSelected && (
                      <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 text-white flex items-center gap-1 shadow-lg font-black text-[10px]">
                        <Check className="w-3 h-3 stroke-[3]" /> HERO
                      </div>
                    )}
                    {isCompanion && !isSelected && (
                      <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-purple-500 text-white flex items-center gap-1 shadow-lg font-black text-[10px]">
                        <Users className="w-3 h-3" /> CO-STAR
                      </div>
                    )}

                    {/* Color swatches */}
                    <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1">
                      <span
                        className="w-4 h-4 rounded-full border-2 border-white/40 shadow-sm"
                        style={{ backgroundColor: char.primary_color }}
                      />
                      <span
                        className="w-4 h-4 rounded-full border-2 border-white/40 shadow-sm"
                        style={{ backgroundColor: char.secondary_color }}
                      />
                    </div>
                  </div>

                  {/* Character Info */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      {/* Avatar + Name row */}
                      <div className="flex items-center gap-2 mb-1">
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-white font-black text-xs flex-shrink-0 shadow-sm"
                          style={{ background: `linear-gradient(135deg, ${char.primary_color || "#4F46E5"}, ${char.secondary_color || "#06B6D4"})` }}
                        >
                          {char.name[0]}
                        </div>
                        <h4 className="font-extrabold text-base text-white group-hover:text-cyan-300 transition-colors">
                          {char.name}
                        </h4>
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-2 mt-1">
                        {char.distinctive_features}
                      </p>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <Glasses className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
                        <span className="truncate">{char.signature_accessory}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Shirt className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                        <span className="truncate">{char.outfit_description}</span>
                      </div>
                    </div>

                    {/* Action row */}
                    <div className="pt-2 flex items-center justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCompanionCharacter(isCompanion ? null : char);
                        }}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors flex items-center gap-1 ${
                          isCompanion
                            ? "bg-purple-500/20 text-purple-300 border-purple-500/50"
                            : "bg-slate-800/80 text-slate-300 border-slate-700 hover:border-purple-400 hover:text-purple-300"
                        }`}
                        title="Set as 2nd character (Co-Star) for Walk & Talk"
                      >
                        <UserPlus className="w-3 h-3" />
                        {isCompanion ? "Remove Co-Star" : "+ Co-Star"}
                      </button>

                      <div className="flex items-center gap-1">
                        {/* Edit in 3D Studio */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            editCharacterInStudio(char, false);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition-colors"
                          title={`Edit ${char.name} in 3D Studio`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        {/* Clone Character */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            editCharacterInStudio(char, true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-300 hover:bg-slate-800 transition-colors"
                          title={`Clone ${char.name} as a new character`}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete Custom Character */}
                        {isCustom && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm(`Delete character ${char.name}?`)) {
                                removeCharacter(char.id);
                              }
                            }}
                            className="text-slate-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-slate-800 transition-colors opacity-80 group-hover:opacity-100"
                            title="Delete custom character"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Advanced Fullscreen Custom 3D Character Studio Workspace */}
      {isCustomizing && mounted && typeof document !== "undefined" && createPortal(
        <form
          onSubmit={handleSave}
          className="fixed inset-0 w-screen h-screen z-[9999] flex flex-col bg-slate-950 overflow-hidden select-none m-0 p-0 animate-in fade-in duration-200"
          style={{ top: 0, left: 0, width: "100vw", height: "100vh" }}
        >
          {/* 1. TOP STICKY STUDIO NAVIGATION BAR */}
          {(() => {
            const isEditMode = Boolean(customCharacter.id && customCharacter.id !== "new");
            return (
              <header className="h-16 px-4 sm:px-6 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between shrink-0 z-20">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-600/30">
                    {isEditMode ? <Pencil className="w-5 h-5 text-white" /> : <Wand2 className="w-5 h-5 text-white" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base sm:text-lg font-black text-white truncate max-w-xs sm:max-w-md">
                        {isEditMode ? `Edit Character: ${customCharacter.name}` : "Custom 3D Disney Character Studio"}
                      </h3>
                      {isEditMode ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                          ID: {customCharacter.id}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          ✨ New 3D Rig
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 hidden sm:block">
                      {isEditMode
                        ? `Modifying specs for ${customCharacter.name}. Click "Update & Save" to update this character in the 3D roster!`
                        : "Real-time 3D character design: body archetype, anatomy sculpt, colors & voice."}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-3">
                  {isEditMode && (
                    <button
                      type="button"
                      onClick={() =>
                        setCustomCharacter({
                          id: "",
                          name: `${customCharacter.name} (Copy)`,
                        })
                      }
                      className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/25 transition-all"
                      title="Duplicate this character into a separate copy"
                    >
                      <Copy className="w-3.5 h-3.5" /> Clone as Copy
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={randomizeCustomCharacter}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition-all"
                  >
                    <Dices className="w-4 h-4" /> <span className="hidden sm:inline">Randomize</span> Face
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCustomizing(false)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
                    title="Close Character Studio (Esc)"
                  >
                    <span>Close</span>
                    <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-800 border border-slate-700 rounded text-slate-300">
                      Esc
                    </kbd>
                  </button>
                </div>
              </header>
            );
          })()}

          {/* 2. MAIN WORKSPACE VIEWPORT (TRUE EDGE-TO-EDGE SPLIT LAYOUT: 45vw canvas / 55vw controls) */}
          <div className="flex-1 flex flex-col lg:flex-row w-full h-[calc(100vh-8rem)] overflow-hidden">
            {/* LEFT 45vw: FULL-HEIGHT 3D CANVAS VIEWPORT */}
            <div className="w-full lg:w-[45vw] lg:min-w-[420px] h-full flex flex-col bg-slate-950 border-r border-slate-800/80 relative overflow-hidden order-2 lg:order-1 shrink-0">
              {/* Canvas Toolbar Header */}
              <div className="h-11 px-4 bg-slate-900/60 border-b border-slate-800/80 flex items-center justify-between z-10 shrink-0">
                <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> Live 3D Face &amp; Model Preview
                </span>
                <select
                  value={previewEnv}
                  onChange={(e) => setPreviewEnv(e.target.value)}
                  className="bg-slate-950 border border-slate-700/80 rounded-lg px-2 py-0.5 text-[10px] font-semibold text-cyan-300 focus:outline-none"
                  title="Preview Background Environment"
                >
                  <option value="sunny_park">Sunny Park</option>
                  <option value="sky_islands">Sky Islands</option>
                  <option value="enchanted_forest">Enchanted Forest</option>
                  <option value="cyber_space">Cyber Space</option>
                  <option value="magical_castle">Magical Castle</option>
                  <option value="underwater_kingdom">Underwater Kingdom</option>
                  <option value="snowy_wonderland">Snowy Wonderland</option>
                </select>
              </div>

              {/* 3D Canvas occupying full available height */}
              <div className="flex-1 relative w-full h-full min-h-[350px] bg-gradient-to-b from-slate-950 via-slate-900/30 to-slate-950 overflow-hidden">
                <ThreeCharacterCanvas
                  ref={customPreviewRef}
                  character={customCharacter}
                  environment={previewEnv}
                  interaction="solo"
                  action="talk"
                  heightClass="h-full"
                  showControls={true}
                />
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 text-[10px] text-slate-300 font-bold bg-slate-950/80 px-3.5 py-1.5 rounded-full border border-slate-800 shadow-lg backdrop-blur-md pointer-events-none">
                  <MoveHorizontal className="w-3 h-3 text-cyan-400 animate-pulse" />
                  DRAG TO ROTATE 360°
                </div>
              </div>

              {/* Character Specs Footer Bar under Canvas */}
              <div className="p-3 bg-slate-900/70 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-gradient-to-r from-indigo-600/30 to-cyan-600/30 border border-cyan-500/40 text-xs font-black text-white">
                    {customCharacter.name || "Custom Hero"}
                  </span>
                  {customCharacter.body_type && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                      {customCharacter.body_type.replace(/_/g, " ")}
                    </span>
                  )}
                  {customCharacter.voice_id && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30 flex items-center gap-1">
                      <Mic className="w-2.5 h-2.5" />
                      Voice
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400">
                  {customCharacter.archetype || "Hero"} • {customCharacter.face_shape || "oval_hero"} • {customCharacter.expression || "happy"}
                </div>
              </div>
            </div>

            {/* RIGHT 55vw: INDEPENDENTLY SCROLLABLE CONFIGURATION CONTROLS */}
            <div className="flex-1 lg:w-[55vw] h-full flex flex-col overflow-y-auto bg-slate-900/30 p-4 sm:p-6 lg:p-8 space-y-6 order-1 lg:order-2">
              {/* Quick Presets Horizontal Bar */}
              <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800/80 shrink-0">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-2">
                  ⚡ Quick Archetype Presets:
                </span>
                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
                  {QUICK_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => setCustomCharacter(tpl.patch)}
                      className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-gradient-to-r ${tpl.gradient} text-white shadow-md hover:scale-105 active:scale-95 transition-all`}
                    >
                      <span>{tpl.emoji}</span>
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tabbed Controls */}
              <div className="space-y-6 flex-1">
                {/* Category Tab Bar — Premium Pills */}
                <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-slate-950 border border-slate-800 sticky top-0 z-10 backdrop-blur-md">
                  {[
                    { id: "model", label: "Model & Skin", icon: <User className="w-3.5 h-3.5" /> },
                    { id: "face", label: "Face & Eyes", icon: <SmilePlus className="w-3.5 h-3.5" /> },
                    { id: "hair", label: "Hair Style", icon: <Scissors className="w-3.5 h-3.5" /> },
                    { id: "outfit", label: "Outfit & Props", icon: <Shirt className="w-3.5 h-3.5" /> },
                    { id: "voice", label: "Voice & Tag", icon: <Mic className="w-3.5 h-3.5" /> },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setBuilderTab(tab.id as CustomizerTab)}
                      className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        builderTab === tab.id
                          ? "bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow-md shadow-indigo-600/40"
                          : "text-slate-400 hover:text-white hover:bg-slate-800"
                      }`}
                    >
                      {tab.icon}
                      {tab.label}
                      {builderTab === tab.id && (
                        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/60" />
                      )}
                    </button>
                  ))}
                </div>

                {/* TAB 1: MODEL & SKIN */}
                {builderTab === "model" && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Character Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={customCharacter.name || ""}
                          onChange={(e) => setCustomCharacter({ name: e.target.value })}
                          placeholder="e.g. Aero, Sara, Leo"
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Archetype / Role
                        </label>
                        <input
                          type="text"
                          value={customCharacter.archetype || ""}
                          onChange={(e) => setCustomCharacter({ archetype: e.target.value })}
                          placeholder="e.g. Royal Sky Princess"
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                    </div>

                    {/* Custom 3D Model Upload (.glb / .gltf) Drag & Drop Card */}
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 shadow-inner">
                      <div className="flex items-center justify-between mb-2.5">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs font-black">
                            3D
                          </div>
                          <div>
                            <h4 className="text-xs font-black text-white flex items-center gap-1.5">
                              Custom 3D Model (.glb / .gltf)
                              {customCharacter.is_custom_model && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                  Active Model
                                </span>
                              )}
                            </h4>
                            <p className="text-[10px] text-slate-400">
                              Import exact character model from Blender, Sketchfab, or Tripo3D
                            </p>
                          </div>
                        </div>

                        {customCharacter.is_custom_model && (
                          <button
                            type="button"
                            onClick={clearCustomCharacterModel}
                            className="text-[10px] font-bold text-rose-400 hover:text-rose-300 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all"
                          >
                            <Trash2 className="w-3 h-3" /> Remove Custom Model
                          </button>
                        )}
                      </div>

                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDraggingFile(true);
                        }}
                        onDragLeave={() => setIsDraggingFile(false)}
                        onDrop={async (e) => {
                          e.preventDefault();
                          setIsDraggingFile(false);
                          const files = e.dataTransfer.files;
                          if (files && files.length > 0) {
                            await handleModelFileUpload(files[0]);
                          }
                        }}
                        onClick={() => fileInputRef.current?.click()}
                        className={`relative cursor-pointer rounded-xl border-2 border-dashed p-4 text-center transition-all ${
                          isDraggingFile
                            ? "border-cyan-400 bg-cyan-500/15 scale-[1.01]"
                            : customCharacter.is_custom_model
                            ? "border-emerald-500/50 bg-emerald-950/25"
                            : "border-slate-700/80 hover:border-slate-500 bg-slate-900/60"
                        }`}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".glb,.gltf"
                          onChange={async (e) => {
                            const files = e.target.files;
                            if (files && files.length > 0) {
                              await handleModelFileUpload(files[0]);
                            }
                          }}
                          className="hidden"
                        />

                        {customCharacter.is_custom_model ? (
                          <div className="flex items-center justify-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                              <Check className="w-4 h-4 stroke-[3]" />
                            </div>
                            <div className="text-left">
                              <div className="text-xs font-bold text-emerald-300">
                                {customCharacter.custom_model_filename || "Custom 3D Model Attached"}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                Auto-scaled to 1.5m & grounded flush at Y=0. Click or drag to replace.
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center gap-1.5">
                            <div className="w-8 h-8 rounded-full bg-slate-800 text-cyan-400 flex items-center justify-center shadow-inner">
                              <Upload className="w-4 h-4" />
                            </div>
                            <div className="text-xs font-semibold text-slate-200">
                              {isDraggingFile ? "Drop your .glb / .gltf file now!" : "Click to browse or drag & drop .glb / .gltf"}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              Universal rig adaptation • Bounding box normalization • Stage auto-fit
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Model Type Grid — 2 columns, premium cards */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-2">
                        3D Character Model Type ({MODEL_TYPES.length} Rigged Models)
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        {MODEL_TYPES.map((m) => {
                          const isActive = customCharacter.body_type === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setCustomCharacter({ body_type: m.id })}
                              className={`relative p-3 rounded-xl border text-left transition-all group/card ${
                                isActive
                                  ? "bg-gradient-to-br from-indigo-900/60 to-purple-900/40 border-indigo-500 shadow-md shadow-indigo-500/20"
                                  : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-indigo-500/50 hover:bg-slate-900/60"
                              }`}
                              style={
                                isActive
                                  ? { boxShadow: "0 0 0 1.5px rgba(99,102,241,0.5), 0 4px 16px rgba(99,102,241,0.15)" }
                                  : {}
                              }
                            >
                              {isActive && (
                                <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center">
                                  <Check className="w-3 h-3 text-white stroke-[3]" />
                                </div>
                              )}
                              <div className="text-xl mb-1">{m.emoji}</div>
                              <div className={`text-xs font-bold ${isActive ? "text-white" : "text-slate-200"}`}>{m.label}</div>
                              <div className="text-[10px] text-slate-400 mt-0.5">{m.tag}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Skin Tone — Premium Circles */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1 pb-1 border-b border-gradient-to-r from-indigo-500 to-cyan-500">
                        <span className="bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent font-black">
                          Skin Tone
                        </span>
                      </label>
                      <div className="flex flex-wrap items-center gap-3 mt-2">
                        {SKIN_TONES.map((tone) => {
                          const isActive = customCharacter.skin_tone === tone;
                          return (
                            <div key={tone} className="relative group/tone flex flex-col items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setCustomCharacter({ skin_tone: tone })}
                                onMouseEnter={() => setHoveredTone(tone)}
                                onMouseLeave={() => setHoveredTone(null)}
                                className={`w-8 h-8 rounded-full border-2 transition-all duration-150 ${
                                  isActive
                                    ? "border-white scale-110 ring-2 ring-cyan-400/60 shadow-md"
                                    : "border-slate-700 hover:scale-110 hover:border-slate-500"
                                }`}
                                style={{ backgroundColor: tone }}
                              />
                              {/* Tooltip */}
                              {hoveredTone === tone && (
                                <span className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-[9px] font-bold bg-slate-800 text-slate-200 px-2 py-0.5 rounded-md border border-slate-700 shadow-lg z-10">
                                  {SKIN_TONE_LABELS[tone] || tone}
                                </span>
                              )}
                            </div>
                          );
                        })}
                        <input
                          type="color"
                          value={customCharacter.skin_tone || "#FCD5B5"}
                          onChange={(e) => setCustomCharacter({ skin_tone: e.target.value })}
                          className="w-8 h-8 rounded-full bg-transparent cursor-pointer border border-slate-600 hover:scale-110 transition-transform"
                          title="Custom Skin Tone"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: FACE & EYES */}
                {builderTab === "face" && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-2">
                        3D Face Sculpt / Shape (Different Unique Faces!)
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {FACE_SHAPES.map((fs) => (
                          <button
                            key={fs.id}
                            type="button"
                            onClick={() => setCustomCharacter({ face_shape: fs.id })}
                            className={`p-2.5 rounded-xl border text-left transition-all ${
                              (customCharacter.face_shape || "oval_hero") === fs.id
                                ? "bg-indigo-500/20 border-indigo-400 text-white shadow-md"
                                : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-indigo-500/50"
                            }`}
                          >
                            <div className="text-xs font-bold">{fs.label}</div>
                            <div className="text-[10px] text-slate-400">{fs.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-2">
                        Disney / Pixar Eye Style
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {EYE_STYLES.map((es) => (
                          <button
                            key={es.id}
                            type="button"
                            onClick={() => setCustomCharacter({ eye_style: es.id })}
                            className={`p-2.5 rounded-xl border text-left transition-all ${
                              (customCharacter.eye_style || "pixar_sparkle") === es.id
                                ? "bg-indigo-500/20 border-indigo-400 text-white shadow-md"
                                : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-indigo-500/50"
                            }`}
                          >
                            <div className="text-xs font-bold">{es.label}</div>
                            <div className="text-[10px] text-slate-400">{es.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          Eye Color
                        </label>
                        {/* Eye color — larger swatches with tooltip */}
                        <div className="flex flex-wrap gap-2 mb-2">
                          {EYE_COLORS.map((ec) => {
                            const isActive = customCharacter.eye_color === ec.value;
                            return (
                              <div key={ec.value} className="relative group/ec flex flex-col items-center">
                                <button
                                  type="button"
                                  onClick={() => setCustomCharacter({ eye_color: ec.value })}
                                  className={`w-7 h-7 rounded-full border-2 transition-all ${
                                    isActive
                                      ? "border-white scale-110 ring-2 ring-white/30 shadow-md"
                                      : "border-slate-700 hover:scale-110 hover:border-slate-400"
                                  }`}
                                  style={{ backgroundColor: ec.hex }}
                                  title={ec.label}
                                />
                                <span className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-[9px] font-bold bg-slate-800 text-slate-200 px-2 py-0.5 rounded-md border border-slate-700 shadow-lg z-10 opacity-0 group-hover/ec:opacity-100 transition-opacity pointer-events-none">
                                  {ec.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        <input
                          type="text"
                          value={customCharacter.eye_color || ""}
                          onChange={(e) => setCustomCharacter({ eye_color: e.target.value })}
                          placeholder="Or type custom color / hex"
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          Facial Details
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {FACIAL_DETAILS.map((fd) => (
                            <button
                              key={fd.id}
                              type="button"
                              onClick={() => setCustomCharacter({ facial_detail: fd.id })}
                              className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border text-left ${
                                (customCharacter.facial_detail || "rosy_cheeks") === fd.id
                                  ? "border-cyan-400 bg-cyan-500/15 text-white"
                                  : "border-slate-800 bg-slate-950 text-slate-300 hover:border-cyan-500/40"
                              }`}
                            >
                              {fd.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Default Facial Expression &amp; Mood
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {EXPRESSIONS.map((ex) => (
                          <button
                            key={ex.id}
                            type="button"
                            onClick={() => setCustomCharacter({ expression: ex.id })}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                              (customCharacter.expression || "happy") === ex.id
                                ? "border-amber-400 bg-amber-500/20 text-amber-200"
                                : "border-slate-800 bg-slate-950 text-slate-400 hover:text-white"
                            }`}
                          >
                            {ex.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 3: HAIR STYLE */}
                {builderTab === "hair" && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-2">
                        3D Hairstyle / Head Sculpt ({HAIR_STYLES.length} Styles)
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {HAIR_STYLES.map((hs) => (
                          <button
                            key={hs.id}
                            type="button"
                            onClick={() => setCustomCharacter({ hair_style: hs.id })}
                            className={`p-2.5 rounded-xl border text-left text-xs font-bold transition-all ${
                              (customCharacter.hair_style || "spiky_hero") === hs.id
                                ? "bg-indigo-500/20 border-indigo-400 text-white shadow-md"
                                : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-indigo-500/50"
                            }`}
                          >
                            {hs.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Hair color — larger swatches with tooltip */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-2">
                        Hair Color
                      </label>
                      <div className="flex flex-wrap gap-3 mb-3">
                        {HAIR_COLORS.map((hc) => {
                          const isActive = customCharacter.hair_color === hc.value;
                          return (
                            <div key={hc.value} className="relative group/hc flex flex-col items-center">
                              <button
                                type="button"
                                onClick={() => setCustomCharacter({ hair_color: hc.value })}
                                className={`w-7 h-7 rounded-full border-2 transition-all ${
                                  isActive
                                    ? "border-white scale-110 ring-2 ring-white/30 shadow-md"
                                    : "border-slate-700 hover:scale-110 hover:border-slate-400"
                                }`}
                                style={{ backgroundColor: hc.hex }}
                                title={hc.label}
                              />
                              <span className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-[9px] font-bold bg-slate-800 text-slate-200 px-2 py-0.5 rounded-md border border-slate-700 shadow-lg z-10 opacity-0 group-hover/hc:opacity-100 transition-opacity pointer-events-none">
                                {hc.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      <input
                        type="text"
                        value={customCharacter.hair_color || ""}
                        onChange={(e) => setCustomCharacter({ hair_color: e.target.value })}
                        placeholder="e.g. Chestnut Brown, Blonde, #FF66AA"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>
                )}

                {/* TAB 4: OUTFIT & PROPS */}
                {builderTab === "outfit" && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-2">
                        3D Outfit Geometry Preset
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {OUTFIT_STYLES.map((os) => (
                          <button
                            key={os.id}
                            type="button"
                            onClick={() => setCustomCharacter({ outfit_style: os.id })}
                            className={`p-2 rounded-xl border text-left text-[11px] font-bold transition-all ${
                              (customCharacter.outfit_style || "adventurer_jacket") === os.id
                                ? "bg-indigo-500/20 border-indigo-400 text-white shadow-md"
                                : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-indigo-500/50"
                            }`}
                          >
                            {os.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-2">
                        3D Prop &amp; Signature Accessory
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {ACCESSORY_TYPES.map((acc) => (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() =>
                              setCustomCharacter({
                                accessory_type: acc.id,
                                signature_accessory: acc.label,
                              })
                            }
                            className={`p-2 rounded-xl border text-left text-[11px] font-bold transition-all ${
                              (customCharacter.accessory_type || "aviator_goggles") === acc.id
                                ? "bg-indigo-500/20 border-indigo-400 text-white shadow-md"
                                : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-indigo-500/50"
                            }`}
                          >
                            {acc.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1 flex items-center gap-1">
                          <Palette className="w-3 h-3 text-cyan-400" /> Primary Outfit Color
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={customCharacter.primary_color || "#2563EB"}
                            onChange={(e) => setCustomCharacter({ primary_color: e.target.value })}
                            className="w-8 h-8 rounded-lg bg-transparent cursor-pointer border border-slate-700"
                          />
                          <span className="text-xs font-mono text-slate-300">{customCharacter.primary_color}</span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1 flex items-center gap-1">
                          <Palette className="w-3 h-3 text-amber-400" /> Accent &amp; Shoes Color
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={customCharacter.secondary_color || "#F59E0B"}
                            onChange={(e) => setCustomCharacter({ secondary_color: e.target.value })}
                            className="w-8 h-8 rounded-lg bg-transparent cursor-pointer border border-slate-700"
                          />
                          <span className="text-xs font-mono text-slate-300">{customCharacter.secondary_color}</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Outfit Description
                        </label>
                        <input
                          type="text"
                          value={customCharacter.outfit_description || ""}
                          onChange={(e) => setCustomCharacter({ outfit_description: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Distinctive Features
                        </label>
                        <input
                          type="text"
                          value={customCharacter.distinctive_features || ""}
                          onChange={(e) => setCustomCharacter({ distinctive_features: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 5: VOICE & TAG */}
                {builderTab === "voice" && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Default Neural Voice Actor (Edge-TTS)
                      </label>
                      <select
                        value={customCharacter.voice_id || "en-US-BrianNeural"}
                        onChange={(e) => setCustomCharacter({ voice_id: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                      >
                        {voices.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name} ({v.description})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Signature Accessory Note
                      </label>
                      <input
                        type="text"
                        value={customCharacter.signature_accessory || ""}
                        onChange={(e) => setCustomCharacter({ signature_accessory: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>
                )}

              </div>
            </div>
          </div>

          {/* 3. STICKY BOTTOM STUDIO ACTION BAR */}
          <footer className="h-16 px-4 sm:px-6 bg-slate-950/95 border-t border-slate-800 flex items-center justify-between shrink-0 z-20">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={randomizeCustomCharacter}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
              >
                Reset / Randomize Face
              </button>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsCustomizing(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-600 text-white shadow-lg shadow-indigo-600/30 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {saving
                  ? "Capturing 3D Portrait & Saving..."
                  : customCharacter.id && customCharacter.id !== "new"
                  ? `💾 Update & Save "${customCharacter.name}"`
                  : "🌟 Save as New Character"}
              </button>
            </div>
          </footer>
        </form>,
        document.body
      )}
    </div>
  );
};
