"use client";

import React, { useState, useRef } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { AspectRatioType, StylePresetType, ScenarioModeType, Character } from "@/types/studio";
import { getAssetUrl } from "@/lib/api";
import {
  Wand2,
  Clock,
  Smartphone,
  Monitor,
  Mic,
  Music,
  Captions,
  Sparkles,
  Palette,
  Lightbulb,
  Users,
  Clapperboard,
  Languages,
  KeyRound,
  CheckCircle2,
  FileText,
  Copy,
  Check,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  BookmarkPlus,
  Search,
  X,
  Star,
  UserPlus,
  RotateCcw,
  ShieldCheck,
  Smile,
  Upload,
  Plus,
  Trash2,
  CheckCircle,
  RefreshCw,
} from "lucide-react";

const TRIAL_SCRIPT_ENGLISH = `# Title: The Golden Meadow Adventure

### Scene 1: Meeting in the Meadow
**Visual:** Ali and Sara meet in a vibrant green meadow filled with blooming wildflowers and glowing magical butterflies.
**Ali:** "Good morning Sara! What a beautiful day for our exciting adventure!"
**Sara:** "Good morning Ali! Look at the crystal bridge sparkling in the distance!"

### Scene 2: Crossing the Crystal Bridge
**Visual:** Ali and Sara walk across a magical glowing footbridge over a clear sparkling river in the forest.
**Ali:** "Step carefully Sara, our teamwork will keep us safe and sound!"
**Sara:** "Together we can explore the whole world! This journey is amazing!"`;

const TRIAL_SCRIPT_URDU = `# Title: دو دوستوں کا خوبصورت سفر

### Scene 1: پھولوں کا باغ
**Visual:** علی اور سارہ صبح کے خوبصورت باغ میں کھڑے ہیں، ہر طرف رنگ برنگے پھول اور پرندے چہچہا رہے ہیں۔
**Ali:** "السلام علیکم سارہ! آج کا دن کتنا خوبصورت ہے، آؤ سیر کرنے چلتے ہیں!"
**Sara:** "وعلیکم السلام علی! دیکھو سامنے کا راستہ کتنا دلکش اور شاندار لگ رہا ہے!"

### Scene 2: جادوئی پل
**Visual:** علی اور سارہ ایک چمکتے ہوئے خوبصورت لکڑی کے پل پر سے خوشی خوشی گزر رہے ہیں۔
**Ali:** "سارہ تم بالکل مت ڈرو، ہماری دوستی اور ہمت ہر راستہ آسان کر دے گی!"
**Sara:** "ہاں علی! جب ہم ساتھ ہوتے ہیں تو ہر مشکل آسان اور ہر سفر یادگار بن جاتا ہے!"`;

const BLANK_SCREENPLAY_TEMPLATE = `# Title: Your Movie Title

### Scene 1: Scene Heading
**Visual:** Cinematic 3D Disney Pixar environment, lighting, and stage action description.
**Character1:** "Spoken line here in quotation marks."
**Character2:** "Response spoken line here in quotation marks."

### Scene 2: Second Scene Heading
**Visual:** Second scene 3D setting and background details.
**Character1:** "Next spoken dialogue line here."
**Character2:** "Final spoken dialogue line here."`;

const MAGICAL_FOREST_SCRIPT = `# THE SECRET OF THE MAGICAL FOREST
## Episode 1: The Mysterious Golden Key

**Genre:** Fantasy, Adventure, Comedy, Mystery  
**Duration:** 8–10 Minutes  
**Animation Style:** Colorful cinematic 3D animated cartoon.

### SCENE 1 — THE QUIET VILLAGE

**Visual:** A beautiful village surrounded by green mountains. Birds are singing, flowers are blooming, and villagers are starting their day. The camera slowly moves toward a small house.

**Narrator:**  
"Far away, beyond the seven mountains, there was a peaceful village called Willow Creek. In this village lived a curious young boy named Leo, who dreamed of discovering something extraordinary."

**Visual:** Leo runs down the stairs carrying a small backpack.

**Leo:**  
"Mom! I'm going outside. Today I'm going to find something amazing!"

**Mother:**  
"Leo! Don't forget your breakfast!"

**Leo:**  
"I'll eat when I become a famous explorer!"

**Mother:**  
"Famous explorers need breakfast too!"

**Visual:** Leo grabs an apple from the table and runs outside.

### SCENE 2 — THE OLD MYSTERIOUS TREE

**Visual:** Leo walks deep into the forest. Tall trees surround him, colorful butterflies fly around, and sunlight shines through the leaves. Suddenly, he notices a giant ancient tree covered with glowing golden symbols.

**Leo:**  
"Whoa! I've never seen this tree before!"

**Visual:** Leo slowly approaches the tree and touches one of the glowing symbols. Suddenly, the ground begins to shake.

**Sound Effect:** BOOOOOOM!

**Leo:**  
"Okay... that definitely wasn't normal!"

**Visual:** A golden light appears between the tree roots. Leo moves closer and discovers an ancient golden key.

**Leo:**  
"A golden key? I wonder what it opens."

**Visual:** The key suddenly floats into his hand and begins glowing brighter.

**Mysterious Voice:**  
"At last... the chosen one has arrived."

**Leo:**  
"Hello? Who said that?"

### SCENE 3 — THE LITTLE GOLDEN FOX

**Visual:** A little golden fox jumps out from behind a bush. Its eyes glow bright blue, and its fluffy tail shines like gold.

**Leo:**  
"AAAAH! A talking fox!"

**Spark:**  
"First of all, I am not just a fox. I am a magical guardian!"

**Leo:**  
"Okay, Mr. Magical Guardian. Why are you so small?"

**Spark:**  
"Excuse me?! I'm the perfect size!"

**Leo:**  
"Hahaha! You look like a walking potato!"

**Spark:**  
"Keep laughing, human. I might turn you into one!"

**Visual:** Spark waves his little paw. Suddenly, Leo's shoes turn into giant bananas.

**Leo:**  
"WHAT?! MY SHOES!"

**Spark:**  
"Now who's laughing?"

**Visual:** Spark starts laughing while Leo looks at his banana shoes in disbelief.

**Narrator:**  
"And just like that, Leo's ordinary day became the beginning of an extraordinary adventure."

### SCENE 4 — THE SECRET OF THE GOLDEN KEY

**Visual:** Leo and Spark sit beside a large tree. The golden key floats between them, releasing magical golden particles.

**Leo:**  
"Tell me something. What is this key?"

**Spark:**  
"This is the Golden Key. It opens the door to the Lost Kingdom."

**Leo:**  
"The Lost Kingdom? Is that a real place?"

**Spark:**  
"Yes. But something terrible happened there many years ago."

**Leo:**  
"What happened?"

**Spark:**  
"The kingdom was protected by a magical crystal called the Heart of Light. But one night, an evil shadow stole its power."

**Visual:** A magical hologram appears in the air, showing a beautiful kingdom slowly turning dark.

**Spark:**  
"Without the crystal, darkness will eventually consume the entire forest."

**Leo:**  
"Can we stop it?"

**Spark:**  
"Maybe. But first, we need to find the Lost Kingdom."

**Leo:**  
"Then let's go!"

**Spark:**  
"Wait! You don't even know how dangerous it is!"

**Leo:**  
"Well, that's why we need an adventure!"

### SCENE 5 — THE DARK BRIDGE

**Visual:** Evening arrives. Leo and Spark reach an old wooden bridge hanging over a deep valley filled with thick fog. The bridge looks broken and dangerous.

**Leo:**  
"Umm... are you sure this bridge is safe?"

**Spark:**  
"Absolutely!"

**Visual:** One wooden plank suddenly breaks and falls into the darkness.

**Spark:**  
"Well... mostly safe."

**Leo:**  
"Mostly?!"

**Visual:** Leo carefully steps onto the bridge. Suddenly, a strange growling sound comes from beneath them.

**Sound Effect:** GRRRRRRR...

**Leo:**  
"Spark... did you hear that?"

**Spark:**  
"Don't move."

**Visual:** Two enormous red eyes appear in the darkness beneath the bridge.

**Leo:**  
"WHAT IS THAT THING?!"

**Spark:**  
"RUN, LEO! IT'S A SHADOW BEAST!"

### SCENE 6 — THE FIRST MAGICAL POWER

**Visual:** The shadow monster jumps toward Leo. Leo slips and almost falls from the bridge.

**Leo:**  
"SPARK! HELP ME!"

**Spark:**  
"Hold the key tightly!"

**Visual:** Leo grabs the golden key with both hands. Suddenly, a powerful golden light bursts from it.

**Sound Effect:** WHOOSHHHH!

**Visual:** A magical golden shield appears around Leo and Spark. The monster crashes into the shield and disappears into black smoke.

**Leo:**  
"I... I did that?"

**Spark:**  
"You just awakened the first power of the Golden Key!"

**Leo:**  
"That was AWESOME!"

**Spark:**  
"Yeah, yeah. Try not to destroy the bridge next time."

**Visual:** Leo and Spark laugh together before continuing their journey.

### SCENE 7 — THE MYSTERIOUS CASTLE

**Visual:** Night falls. Leo and Spark finally reach the top of a mountain. In the distance, they see a magnificent ancient castle floating above the clouds. Blue waterfalls flow from the mountains, and mysterious lights surround the castle.

**Leo:**  
"Is that... the Lost Kingdom?"

**Spark:**  
"Yes. And someone has been waiting for you."

**Leo:**  
"Who?"

**Visual:** Suddenly, a mysterious young girl appears behind them. She wears a beautiful purple dress, has long silver hair, and her eyes glow silver.

**Princess Aria:**  
"Give me the Golden Key."

**Leo:**  
"Who are you?"

**Princess Aria:**  
"I am Princess Aria. And if you don't give me that key..."

**Visual:** The sky suddenly turns black. A huge shadow appears behind the castle.

**Princess Aria:**  
"...the entire kingdom will be destroyed."

**Leo:**  
"Spark... what's happening?"

**Visual:** Spark steps backward, looking terrified.

**Spark:**  
"Impossible..."

**Leo:**  
"What?"

**Spark:**  
"She's supposed to be dead!"

**Visual:** Princess Aria slowly raises her hand. Purple magical energy surrounds her. The golden key begins shaking in Leo's hand.

**Narrator:**  
"But the biggest secret was not hidden inside the Lost Kingdom... it was hidden inside Leo himself."

**Visual:** The screen turns completely black. Two mysterious red eyes appear for a moment.

**Sound Effect:** EVIL LAUGHTER...

# END OF EPISODE 1

**NEXT EPISODE: THE PRINCESS'S DARK SECRET**`;

const RAPUNZEL_SCRIPT = `# RAPUNZEL & FLYNN RIDER
## The Magic of the Moonlight

### SCENE 1 — THE ROYAL GARDEN
**Time:** Evening

**Visual:** A beautiful royal garden filled with glowing flowers. Rapunzel is painting a picture of the sunset. Flynn Rider walks toward her carrying a mysterious golden box.

**Flynn:** Rapunzel! Guess what I found today?

**Rapunzel:** Another stolen crown?

**Flynn:** First of all, I prefer the word borrowed.

**Rapunzel:** Flynn!

**Flynn:** Okay, okay. This time, I found something completely different.

**Visual:** Flynn opens the golden box. A tiny glowing crystal floats above it.

**Rapunzel:** Wow! What is that?

**Flynn:** I have absolutely no idea.

**Rapunzel:** You brought something magical into the palace without knowing what it does?

**Flynn:** When you say it like that, it sounds irresponsible.

**Rapunzel:** Flynn!

**Flynn:** But look how beautiful it is!

**Visual:** The crystal suddenly flashes. A magical beam shoots into the sky.

**Rapunzel:** Oh no!

**Flynn:** That's probably not supposed to happen.

### SCENE 2 — THE MAGIC FOREST
**Time:** Night

**Visual:** Rapunzel and Flynn ride through a beautiful forest on Maximus. Glowing blue butterflies fly around them.

**Rapunzel:** The crystal is leading us somewhere.

**Flynn:** Wonderful. A mysterious glowing object leading us into a dark forest. This is exactly how every terrible adventure begins.

**Rapunzel:** You love adventures!

**Flynn:** I love adventures when they involve treasure and comfortable beds.

**Visual:** They arrive at a giant ancient tree. A glowing doorway appears inside its trunk.

**Rapunzel:** Flynn, look!

**Visual:** The tree opens its eyes. Golden magical lights surround Rapunzel.

**Magic Tree:** The golden princess has returned.

**Rapunzel:** Princess? How do you know who I am?

**Magic Tree:** Your hair carries the power of the moonlight.

**Flynn:** And what about me?

**Magic Tree:** You carry the power of...

**Flynn:** Handsome?

**Magic Tree:** Trouble.

**Flynn:** That's surprisingly accurate.

### SCENE 3 — THE MAGICAL CHALLENGE

**Visual:** The tree creates a floating bridge over a deep magical river.

**Magic Tree:** Only two hearts working together can restore the crystal.

**Rapunzel:** We can do that!

**Flynn:** Absolutely. We are excellent at working together.

**Visual:** Flynn steps onto the bridge. The bridge suddenly disappears beneath his feet.

**Flynn:** I would like to change my answer!

**Rapunzel:** Flynn, grab my hand!

**Visual:** Rapunzel's golden hair glows. She swings her hair around a magical branch and pulls Flynn back to safety.

**Flynn:** You know, I was completely in control of that situation.

**Rapunzel:** Really?

**Flynn:** Completely terrified, but in control.

**Visual:** They reach the center of the bridge. Rapunzel holds the crystal while Flynn places his hand beside hers.

**Rapunzel:** Together?

**Flynn:** Together.

**Visual:** A golden light surrounds them. The crystal becomes brighter and releases hundreds of glowing butterflies.

### SCENE 4 — THE ROMANTIC MOMENT

**Time:** Midnight

**Visual:** The forest transforms into a magical garden. Glowing flowers bloom around Rapunzel and Flynn.

**Rapunzel:** Flynn, this is incredible.

**Flynn:** I have to admit, this adventure was worth it.

**Rapunzel:** Even without treasure?

**Flynn:** Well, I did find something more valuable.

**Rapunzel:** What?

**Flynn:** A very handsome reflection in that magical crystal.

**Rapunzel:** Flynn!

**Visual:** Rapunzel laughs and gently pushes his shoulder.

**Flynn:** Okay, okay. The truth is...

**Visual:** Flynn takes Rapunzel's hand.

**Flynn:** Every adventure is better when I'm with you.

**Rapunzel:** And every adventure becomes more interesting when you stop talking.

**Flynn:** That's probably never going to happen.

**Visual:** They laugh together beneath the glowing moon.

### SCENE 5 — THE HAPPY ENDING

**Visual:** Rapunzel and Flynn return to the royal garden. The crystal floats above them and transforms into a beautiful golden flower.

**Rapunzel:** What should we do with the crystal?

**Flynn:** Keep it somewhere safe.

**Rapunzel:** Where?

**Flynn:** Somewhere nobody can find it.

**Visual:** Flynn looks directly at the camera.

**Flynn:** Especially people who look exactly like me.

**Rapunzel:** Flynn!

**Visual:** Maximus suddenly appears and snatches the crystal.

**Flynn:** Hey! That's mine!

**Visual:** Maximus runs away. Pascal sits on Rapunzel's shoulder and laughs.

**Rapunzel:** I think Maximus deserves it.

**Flynn:** Great. Even the horse is stealing my treasure now.

**Visual:** Rapunzel and Flynn laugh as golden lanterns rise into the night sky.

**NARRATOR:** And from that night on, Rapunzel and Flynn discovered that the greatest magic in the world wasn't hidden in a crystal...

**Visual:** Rapunzel holds Flynn's hand.

**NARRATOR:** It was the magic of being together.

**FADE OUT.**

**THE END**`;

const FLYNN_TOWER_CLIMB_SCRIPT = `# Title: Flynn Rider Climbs Rapunzel's Tower

### Scene 1: The Tower Approach & Climbing Rope
**Visual:** Flynn Rider throws a rope over Rapunzel's stone tower and climbs up to the high window sill.
**Flynn Rider:** "Alright tall stone tower, let's see what secrets you're keeping up there!"
**Rapunzel:** "Who is down there, and why are you climbing my tower window?!"

### Scene 2: Entering the Tower Chamber
**Visual:** Flynn Rider steps inside the stone tower chamber as Rapunzel holds her glowing golden hair.
**Flynn Rider:** "I'm Flynn Rider, and I must say, the view from up here is fantastic!"
**Rapunzel:** "You must promise to take me to see the floating lanterns!"`;

const LAZY_RABBIT_SCRIPT = `# Title: The Lazy Rabbit – A Lesson About Hard Work

### Scene 1: The Beautiful Green Forest
**Visual:** A beautiful, colorful 3D animated forest filled with tall green trees, blooming flowers, butterflies, and a sparkling river. A cute white rabbit named Benny is sleeping under a large tree. The camera slowly moves closer to Benny as warm sunlight shines on his face.
**Narrator:** "Once upon a time, in a beautiful forest, there lived a little rabbit named Benny. He was cute, funny, and very lazy!"
**Benny:** "Five more minutes! I don't want to wake up!"

### Scene 2: Benny Refuses to Work
**Visual:** Benny wakes up and stretches his arms. Nearby, a hardworking squirrel is collecting nuts, while a little deer is gathering fresh fruits. Benny watches them from under the tree and laughs. The camera pans from the busy animals to Benny relaxing on the grass.
**Squirrel:** "Good morning, Benny! Come and help us collect food for winter!"
**Benny:** "Oh, no! I'm too tired. I'll do it tomorrow!"
**Deer:** "But winter is coming soon, Benny!"
**Benny:** "Don't worry! There is plenty of time!"

### Scene 3: The Wise Old Turtle
**Visual:** An old green turtle slowly walks toward Benny, carrying a small basket of fruits. The camera focuses on the turtle's kind face and then moves toward Benny, who is eating a juicy carrot.
**Turtle:** "Benny, my little friend, remember that hard work today brings happiness tomorrow."
**Benny:** "Why work so hard? I just want to play and sleep!"
**Turtle:** "One day, you will understand the importance of hard work."

### Scene 4: Winter Arrives
**Visual:** The beautiful forest slowly transforms into a snowy winter wonderland. Snowflakes fall from the sky, trees become covered in white snow, and the river begins to freeze. Animals return to their warm homes with food supplies. Benny stands outside his empty little home, shivering in the cold.
**Benny:** "Oh no! It's freezing! And I don't have any food!"
**Benny:** "I should have collected food when everyone else was working!"

### Scene 5: Benny Asks for Help
**Visual:** Benny walks through the snowy forest, looking tired and hungry. He sees the squirrel sitting inside a cozy wooden house with plenty of nuts. Warm golden light shines through the window. Benny knocks gently on the door.
**Benny:** "Hello, Squirrel! Can you please help me? I'm very hungry!"
**Squirrel:** "Of course, Benny! Come inside. You can share our food."
**Benny:** "Thank you so much! I'm sorry I didn't listen to you."

### Scene 6: Benny Learns His Lesson
**Visual:** Benny sits beside the squirrel, deer, and turtle near a warm fireplace. Everyone shares delicious food. The camera slowly moves around the happy friends as they smile and laugh together.
**Turtle:** "It's never too late to change, Benny. Tomorrow is a new opportunity."
**Benny:** "You're right! From now on, I promise to work hard and help my friends!"
**Deer:** "That's wonderful, Benny! We can work together!"

### Scene 7: A New Beginning
**Visual:** Spring arrives. The snow melts, colorful flowers bloom, and birds sing in the trees. Benny happily collects carrots, helps the squirrel gather nuts, and plants vegetables with his friends. The camera follows Benny running joyfully through the beautiful forest.
**Benny:** "Look at me! I'm working hard, and I'm having so much fun!"
**Squirrel:** "We're proud of you, Benny!"
**Narrator:** "From that day forward, Benny became one of the hardest-working animals in the forest. He discovered that hard work, friendship, and helping others make life wonderful!"

### Scene 8: The Happy Ending
**Visual:** Benny and all his forest friends stand together on a beautiful green hill. The golden sunset shines behind them. Everyone smiles and waves toward the camera. The camera slowly zooms out, revealing the magical forest and a beautiful rainbow.
**Benny:** "Remember, friends! Don't wait until tomorrow to do what you can do today!"
**Narrator:** "And that is how the lazy rabbit learned an important lesson about hard work!"
**All Characters:** "Thank you for watching! See you in the next adventure!"`;

type StoryPreset = {
  id: string;
  label: string;
  badge: string;
  heroId: string;
  companionId: string;
  style: StylePresetType;
  scenario: ScenarioModeType;
  prompt: string;
};

const STORY_PRESETS: StoryPreset[] = [
  {
    id: "lazy_rabbit_story",
    label: "The Lazy Rabbit (Benny & Friends)",
    badge: "8-Scene 3D Feature",
    heroId: "char_benny_rabbit",
    companionId: "char_sammy_squirrel",
    style: "3d_pixar",
    scenario: "auto",
    prompt: LAZY_RABBIT_SCRIPT,
  },
  {
    id: "flynn_tower_climb",
    label: "Flynn Climbs Rapunzel's Tower",
    badge: "3D Physics Climb",
    heroId: "char_flynn_rider",
    companionId: "char_rapunzel",
    style: "3d_pixar",
    scenario: "face_to_face",
    prompt: FLYNN_TOWER_CLIMB_SCRIPT,
  },
  {
    id: "magical_forest_ep1",
    label: "The Magical Forest (Leo & Spark)",
    badge: "7-Scene 3D Feature",
    heroId: "char_leo_explorer",
    companionId: "char_spark_fox",
    style: "3d_pixar",
    scenario: "auto",
    prompt: MAGICAL_FOREST_SCRIPT,
  },
  {
    id: "rapunzel_moonlight",
    label: "Rapunzel & Flynn Script",
    badge: "5-Scene Fairytale",
    heroId: "char_rapunzel",
    companionId: "char_flynn_rider",
    style: "disney_classic",
    scenario: "auto",
    prompt: RAPUNZEL_SCRIPT,
  },
  {
    id: "kids_walk_talk",
    label: "Kids Walk & Talk",
    badge: "Scrolling Scenery",
    heroId: "char_zayan_boy",
    companionId: "char_hina_girl",
    style: "3d_pixar",
    scenario: "walk_and_talk",
    prompt:
      "Zayan and Hina walk horizontally side-by-side along the neighborhood park path, talking happily while lush trees, cottages, lamp posts, and glowing fountains pass behind them.",
  },
  {
    id: "kids_park_slide",
    label: "Park Bench & Slide",
    badge: "3D Props",
    heroId: "char_aarav_boy",
    companionId: "char_maya_girl",
    style: "3d_pixar",
    scenario: "play_slide",
    prompt:
      "Aarav and Maya sit together on the wooden park bench chatting about sunny clouds, then race over to play and glide joyfully down the colorful 3D rainbow playground slide.",
  },
  {
    id: "trial_meadow_en",
    label: "Ali & Sara (English Trial)",
    badge: "2-Person Template",
    heroId: "char_zayan_boy",
    companionId: "char_hina_girl",
    style: "3d_pixar",
    scenario: "auto",
    prompt: TRIAL_SCRIPT_ENGLISH,
  },
  {
    id: "trial_meadow_ur",
    label: "علی اور سارہ (Urdu Trial)",
    badge: "اردو اسکرپٹ",
    heroId: "char_zayan_boy",
    companionId: "char_hina_girl",
    style: "3d_pixar",
    scenario: "auto",
    prompt: TRIAL_SCRIPT_URDU,
  },
  {
    id: "kids_sleep_bed",
    label: "Cozy Bedtime",
    badge: "Bedroom Prop",
    heroId: "char_sana_girl",
    companionId: "char_hamza_boy",
    style: "3d_pixar",
    scenario: "sleep_bed",
    prompt:
      "At night under warm starlight windows, Sana and Hamza whisper goodnight wishes and drift peacefully to sleep tucked inside their cozy wooden 3D beds.",
  },
];

export const DirectorPrompt: React.FC = () => {
  const {
    storyPrompt,
    setStoryPrompt,
    targetDuration,
    setTargetDuration,
    aspectRatio,
    setAspectRatio,
    stylePreset,
    setStylePreset,
    scenarioMode,
    setScenarioMode,
    language,
    setLanguage,
    voiceId,
    setVoiceId,
    companionVoiceId,
    setCompanionVoiceId,
    narratorVoiceId,
    setNarratorVoiceId,
    voices,
    backgroundMusic,
    setBackgroundMusic,
    includeSubtitles,
    setIncludeSubtitles,
    isGeneratingScript,
    aiVisualProgress,
    health,
    saveGeminiKey,
    generateStoryboard,
    activeCharacter,
    setActiveCharacter,
    companionCharacter,
    setCompanionCharacter,
    characters,
    storyCast,
    setStoryCast,
    assignStoryCharacterModel,
    addStoryCharacter,
    removeStoryCharacter,
    updateStoryCharacterVoice,
  } = useStudioStore();

  const [geminiInput, setGeminiInput] = useState("");
  const [savingKey, setSavingKey] = useState(false);
  const [showFormatGuide, setShowFormatGuide] = useState(false);
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [charSearchQuery, setCharSearchQuery] = useState("");
  const [charCategory, setCharCategory] = useState<"all" | "forest" | "kids" | "fairytale" | "creatures">("all");
  const [isCastDrawerOpen, setIsCastDrawerOpen] = useState(false);
  const [targetSlotIndex, setTargetSlotIndex] = useState<number | null>(null);
  const [uploadSlotIndex, setUploadSlotIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const effectiveCast: Character[] =
    storyCast && storyCast.length > 0
      ? storyCast
      : ([activeCharacter, companionCharacter].filter(Boolean) as Character[]);

  const handleAutoDetectSpeakers = () => {
    if (!storyPrompt.trim()) {
      alert("Please write or paste your screenplay with dialogue lines first.");
      return;
    }
    const speakerRegex = /(?:^|\n)\s*(?:\*\*)?([A-Za-z0-9_'\s]{2,25}?)(?:\*\*)?\s*:\s*(?:["“']|.*)/g;
    const detected = new Set<string>();
    const reserved = new Set([
      "visual", "sound effect", "sfx", "scene", "title", "time", "note", "fade", "the end", "narrator", "camera", "action", "shot", "cut"
    ]);

    let match;
    while ((match = speakerRegex.exec(storyPrompt)) !== null) {
      const rawName = match[1].trim();
      if (rawName && !reserved.has(rawName.toLowerCase()) && !/^(scene|visual|sound|camera|note)/i.test(rawName)) {
        detected.add(rawName);
      }
    }

    if (detected.size === 0) {
      alert("No speaker dialogue lines found in screenplay. Use format: **CharacterName:** \"Dialogue\"");
      return;
    }

    const currentCast =
      storyCast && storyCast.length > 0
        ? [...storyCast]
        : ([activeCharacter, companionCharacter].filter(Boolean) as Character[]);
    const existingNames = new Set(currentCast.map((c) => c.name.toLowerCase()));
    const newCast: Character[] = [...currentCast];

    const availableModels = characters.filter((c) => !newCast.some((existing) => existing.id === c.id));
    let modelIdx = 0;

    detected.forEach((speakerName) => {
      if (!existingNames.has(speakerName.toLowerCase())) {
        const matchedModel = characters.find(
          (c) =>
            c.name.toLowerCase().includes(speakerName.toLowerCase()) ||
            speakerName.toLowerCase().includes(c.name.toLowerCase())
        );
        const chosenModel = matchedModel || (availableModels[modelIdx % (availableModels.length || 1)] || characters[0]);
        modelIdx++;

        if (chosenModel) {
          newCast.push({
            ...chosenModel,
            name: speakerName,
          });
          existingNames.add(speakerName.toLowerCase());
        }
      }
    });

    setStoryCast(newCast);
  };

  const handleSlotModelUpload = async (slotIdx: number, file: File) => {
    if (!file.name.toLowerCase().endsWith(".glb") && !file.name.toLowerCase().endsWith(".gltf")) {
      alert("Please upload a 3D model in .glb or .gltf format!");
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    try {
      const { parseCustomGLBModel, cacheCustomModel } = await import("@/lib/threeAssetResolver");
      const buffer = await file.arrayBuffer();
      const normalized = await parseCustomGLBModel(buffer);
      const targetChar = effectiveCast[slotIdx];
      const cacheKey = targetChar?.id || objectUrl;
      cacheCustomModel(cacheKey, normalized);
    } catch (err) {
      console.warn("[DirectorPrompt] Failed to parse custom model:", err);
    }

    const currentCast =
      storyCast && storyCast.length > 0
        ? [...storyCast]
        : ([activeCharacter, companionCharacter].filter(Boolean) as Character[]);

    const updated = currentCast.map((c, i) =>
      i === slotIdx
        ? {
            ...c,
            is_custom_model: true,
            model_3d_url: objectUrl,
            custom_model_filename: file.name,
          }
        : c
    );
    setStoryCast(updated);
  };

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

  const filteredSearchChars = characters.filter((char) => {
    if (charSearchQuery.trim()) {
      const q = charSearchQuery.toLowerCase().trim();
      const match =
        char.name.toLowerCase().includes(q) ||
        (char.archetype || "").toLowerCase().includes(q) ||
        (char.body_type || "").toLowerCase().includes(q) ||
        (char.distinctive_features || "").toLowerCase().includes(q) ||
        (char.outfit_description || "").toLowerCase().includes(q);
      if (!match) return false;
    }

    if (charCategory === "all") return true;
    if (charCategory === "forest") {
      return (
        ["char_benny_rabbit", "char_sammy_squirrel", "char_daisy_deer", "char_shelly_turtle", "char_narrator_owl"].includes(char.id) ||
        /\b(rabbit|bunny|squirrel|deer|turtle|owl)\b/i.test(char.archetype || "")
      );
    }
    if (charCategory === "kids") {
      return (
        ["child_boy", "child_girl", "kid_boy", "kid_girl", "chibi_hero"].includes(char.body_type || "") ||
        /\b(kid|boy|girl|child)\b/i.test(char.archetype || "")
      );
    }
    if (charCategory === "fairytale") {
      return (
        char.id.includes("rapunzel") ||
        char.id.includes("flynn") ||
        ["hero_boy", "hero_girl", "princess", "fairy", "teen_hero", "superhero", "astronaut", "wizard", "professor"].includes(
          char.body_type || ""
        )
      );
    }
    if (charCategory === "creatures") {
      return ["animal_cat", "cat", "dragon_pet", "dragon", "bunny", "robot", "horse", "chameleon", "squirrel", "deer", "turtle", "owl"].includes(char.body_type || "");
    }
    return true;
  });

  const isBennyInScript = /\b(benny|lazy rabbit|white rabbit)\b/i.test(storyPrompt);
  const isSquirrelInScript = /\b(squirrel|sammy)\b/i.test(storyPrompt);
  const isDeerInScript = /\b(deer|daisy)\b/i.test(storyPrompt);
  const isTurtleInScript = /\b(turtle|shelly)\b/i.test(storyPrompt);
  const detectedStoryAnimals = isBennyInScript || (isSquirrelInScript && isDeerInScript);

  const handleAutoCastLazyRabbit = () => {
    const benny = characters.find((c) => c.id === "char_benny_rabbit" || c.name.toLowerCase().includes("benny"));
    const squirrel = characters.find((c) => c.id === "char_sammy_squirrel" || c.name.toLowerCase().includes("squirrel"));
    if (benny) setActiveCharacter(benny);
    if (squirrel) setCompanionCharacter(squirrel);
  };

  const handleCopyTemplate = () => {
    navigator.clipboard.writeText(BLANK_SCREENPLAY_TEMPLATE);
    setCopiedTemplate(true);
    setTimeout(() => setCopiedTemplate(false), 2000);
  };

  const handleInsertTrialEnglish = () => {
    setLanguage("en");
    setStoryPrompt(TRIAL_SCRIPT_ENGLISH);
  };

  const handleInsertTrialUrdu = () => {
    setLanguage("ur");
    setStoryPrompt(TRIAL_SCRIPT_URDU);
  };

  const handleSaveGeminiKey = async () => {
    setSavingKey(true);
    try {
      await saveGeminiKey(geminiInput);
      setGeminiInput("");
    } catch (err: any) {
      alert(err.message || "Could not save Gemini API key");
    } finally {
      setSavingKey(false);
    }
  };

  const applyPreset = (preset: StoryPreset) => {
    const hero = characters.find((c) => c.id === preset.heroId);
    const comp = characters.find((c) => c.id === preset.companionId) || null;
    if (hero) setActiveCharacter(hero);
    if (comp) setCompanionCharacter(comp);
    setStylePreset(preset.style);
    setScenarioMode(preset.scenario);
    setStoryPrompt(preset.prompt);
  };

  return (
    <div className="studio-panel space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <h3 className="text-xl font-black text-white flex items-center gap-2">
            <Clapperboard className="w-5 h-5 text-indigo-400" />
            Screenplay &amp; Scene Direction
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Input your screenplay or story concept — the studio automatically analyzes visual cues, biomes, camera choreography, and multi-character casting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Language / Voice Mode Switch */}
          <div className="flex items-center p-1 rounded-xl bg-[#0E131F] border border-emerald-500/30">
            <span className="px-2 text-[11px] text-emerald-400 font-bold flex items-center gap-1">
              <Languages className="w-3.5 h-3.5" /> Voice:
            </span>
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                language === "en"
                  ? "bg-emerald-500 text-slate-950 shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage("ur")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                language === "ur"
                  ? "bg-emerald-500 text-slate-950 shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              اردو Urdu
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsCastDrawerOpen(!isCastDrawerOpen)}
            className="studio-btn-secondary text-xs"
          >
            <Search className="w-3.5 h-3.5 text-cyan-400" />
            <span>{isCastDrawerOpen ? "Close Cast Search" : "Search Character Models"}</span>
          </button>
        </div>
      </div>

      {/* 🌟 Professional Story Character Casting & Search Bar Section */}
      <div className="p-4 sm:p-5 studio-card space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                Story Cast Rig
              </span>
              <h4 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-cyan-400" />
                Cast Characters for this Story
              </h4>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Select or search your <strong>Lead Hero</strong> and optional <strong>Co-Star</strong> according to your story scenes.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsCastDrawerOpen(true);
                setCharCategory("forest");
              }}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 transition-all"
            >
              🐰 Benny &amp; Forest Friends
            </button>
            <button
              type="button"
              onClick={() => setIsCastDrawerOpen(!isCastDrawerOpen)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-indigo-600/30 hover:bg-indigo-600 border border-indigo-500/40 text-slate-100 transition-all shadow-sm"
            >
              <Search className="w-3.5 h-3.5 text-cyan-400" />
              {isCastDrawerOpen ? "Hide Search" : "Search All Characters"}
              {isCastDrawerOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Hidden File Input for Custom 3D Model Upload per slot */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".glb,.gltf"
          className="hidden"
          onChange={async (e) => {
            const files = e.target.files;
            if (files && files.length > 0 && uploadSlotIndex !== null) {
              await handleSlotModelUpload(uploadSlotIndex, files[0]);
              setUploadSlotIndex(null);
            }
          }}
        />

        {/* Dynamic Multi-Character Story Cast Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {effectiveCast.map((char, idx) => {
            const isHero = idx === 0;
            const isCoStar = idx === 1;
            const slotBadge = isHero ? "👑 Lead Hero" : isCoStar ? "✨ Co-Star" : `🎭 Cast #${idx + 1}`;
            const borderColor = isHero
              ? "border-cyan-500/50"
              : isCoStar
              ? "border-purple-500/50"
              : "border-indigo-500/30";

            return (
              <div
                key={char.id ? `${char.id}_${idx}` : `cast_slot_${idx}`}
                className={`flex flex-col justify-between p-3.5 rounded-xl bg-slate-900/90 border ${borderColor} shadow-md space-y-3 relative group`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-xl p-0.5 flex-shrink-0 shadow-md ${
                        isHero
                          ? "bg-gradient-to-br from-indigo-500 to-cyan-500"
                          : isCoStar
                          ? "bg-gradient-to-br from-purple-500 to-pink-500"
                          : "bg-slate-800"
                      }`}
                    >
                      {char.preview_image_url ? (
                        <img
                          src={`${getAssetUrl(char.preview_image_url)}?v=${char.created_at || "1"}`}
                          alt={char.name}
                          className="w-full h-full object-cover rounded-[10px]"
                        />
                      ) : (
                        <div
                          className="w-full h-full rounded-[10px] flex items-center justify-center font-bold text-white text-base shadow-inner"
                          style={{ backgroundColor: char.primary_color || "#4F46E5" }}
                        >
                          {char.name?.[0] || "C"}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-1.5 py-0.5 text-[9px] font-black uppercase rounded border ${
                            isHero
                              ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40"
                              : isCoStar
                              ? "bg-purple-500/20 text-purple-300 border-purple-500/40"
                              : "bg-indigo-500/20 text-indigo-300 border-indigo-500/40"
                          }`}
                        >
                          {slotBadge}
                        </span>
                        {char.is_custom_model && (
                          <span className="px-1.5 py-0.5 text-[9px] font-black uppercase rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            Custom 3D
                          </span>
                        )}
                      </div>
                      <h5 className="font-extrabold text-white text-sm truncate mt-0.5">{char.name}</h5>
                      <p className="text-[11px] text-cyan-400 font-semibold truncate">
                        Model: {char.archetype || char.body_type || "3D Mesh"}
                      </p>
                    </div>
                  </div>

                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() => removeStoryCharacter(idx)}
                      className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                      title="Remove character slot"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800 text-[11px]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Mic className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <select
                      value={char.voice_id || "en-US-GuyNeural"}
                      onChange={(e) => updateStoryCharacterVoice(idx, e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 text-[10px] text-slate-300 focus:outline-none focus:border-cyan-500 truncate max-w-[130px]"
                    >
                      {voices && voices.length > 0 ? (
                        voices.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name || v.id.replace("en-US-", "").replace("Neural", "")}
                          </option>
                        ))
                      ) : (
                        <option value={char.voice_id || "en-US-GuyNeural"}>
                          {char.voice_id ? char.voice_id.replace("en-US-", "").replace("Neural", "") : "Default Voice"}
                        </option>
                      )}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setTargetSlotIndex(idx);
                        setIsCastDrawerOpen(true);
                        setCharCategory("all");
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-cyan-600/30 border border-slate-700 hover:border-cyan-500/50 text-[11px] font-bold text-cyan-300 transition-all flex items-center gap-1 shadow-sm"
                      title="Assign or swap 3D model from library"
                    >
                      <Search className="w-3 h-3" /> Assign 3D
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadSlotIndex(idx);
                        fileInputRef.current?.click();
                      }}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600/30 border border-slate-700 hover:border-indigo-500/50 text-slate-300 hover:text-indigo-300 transition-all"
                      title="Upload custom .glb / .gltf 3D model for this character"
                    >
                      <Upload className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Manual Story Cast Assignment Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-950/70 border border-white/[0.06]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => addStoryCharacter("Character " + (effectiveCast.length + 1))}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600/30 hover:bg-indigo-600 border border-indigo-500/40 text-indigo-200 hover:text-white transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" /> Add Character Slot
            </button>
            <button
              type="button"
              onClick={handleAutoDetectSpeakers}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 transition-all shadow-sm"
              title="Automatically detect dialogue speakers from script and create cast slots"
            >
              <Sparkles className="w-3.5 h-3.5" /> ⚡ Auto-Detect Speakers from Script
            </button>
          </div>

          <div className="text-[11px] text-slate-400 font-medium">
            {effectiveCast.length} Character{effectiveCast.length > 1 ? "s" : ""} Assigned • Fully Preserved in All Scenes
          </div>
        </div>

        {/* Expandable Character Search Bar & Live Grid */}
        {isCastDrawerOpen && (
          <div className="p-4 rounded-xl bg-slate-900/95 border border-indigo-500/40 space-y-3.5 animate-fadeIn">
            {/* Target Slot Assignment Banner */}
            {targetSlotIndex !== null && (
              <div className="flex items-center justify-between p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/40 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                  <span className="font-extrabold text-cyan-300">
                    Assigning 3D Model to:
                  </span>
                  <span className="text-white font-bold">
                    {effectiveCast[targetSlotIndex]?.name || `Character ${targetSlotIndex + 1}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setTargetSlotIndex(null)}
                  className="px-2 py-0.5 rounded text-[11px] font-bold text-slate-400 hover:text-white bg-slate-800 transition-all"
                >
                  Cancel Assignment
                </button>
              </div>
            )}

            {/* Search Input & Category Filters */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-cyan-400" />
                <input
                  type="text"
                  value={charSearchQuery}
                  onChange={(e) => setCharSearchQuery(e.target.value)}
                  placeholder="Search characters by name (Benny, Squirrel, Turtle, Deer, Owl, Rapunzel, Leo...)..."
                  className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
                {charSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setCharSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "all", label: `⭐ All (${characters.length})` },
                  { id: "forest", label: `🐰 Forest Friends (${forestCount})` },
                  { id: "kids", label: `👶 Kids (${kidsCount})` },
                  { id: "fairytale", label: `🏰 Fairytale (${fairytaleCount})` },
                  { id: "creatures", label: `🐾 Creatures (${creaturesCount})` },
                ].map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setCharCategory(pill.id as any)}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all ${
                      charCategory === pill.id
                        ? "bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow-sm"
                        : "bg-slate-950 text-slate-300 border border-slate-800 hover:border-indigo-500/50"
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Character Search Results Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 max-h-[360px] overflow-y-auto pr-1">
              {filteredSearchChars.map((char) => {
                const isHero = activeCharacter?.id === char.id;
                const isCoStar = companionCharacter?.id === char.id;

                return (
                  <div
                    key={char.id}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 transition-all ${
                      isHero
                        ? "bg-slate-950/90 border-cyan-500 ring-1 ring-cyan-500/50 shadow-md"
                        : isCoStar
                          ? "bg-slate-950/90 border-purple-500 ring-1 ring-purple-500/50 shadow-md"
                          : "bg-slate-950/70 border-slate-800 hover:border-indigo-500/50 hover:bg-slate-950"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-slate-800 overflow-hidden flex-shrink-0 border border-slate-700">
                        {char.preview_image_url ? (
                          <img
                            src={`${getAssetUrl(char.preview_image_url)}?v=${char.created_at || "1"}`}
                            alt={char.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center font-bold text-white text-xs">
                            {char.name[0]}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h5 className="font-extrabold text-white text-xs truncate">{char.name}</h5>
                        <p className="text-[10px] text-cyan-400 truncate">{char.archetype}</p>
                        <span className="text-[9px] text-slate-500 uppercase block truncate">
                          {char.body_type?.replace(/_/g, " ")}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1 flex-shrink-0">
                      {targetSlotIndex !== null ? (
                        <button
                          type="button"
                          onClick={() => {
                            assignStoryCharacterModel(targetSlotIndex, char);
                            setTargetSlotIndex(null);
                            setIsCastDrawerOpen(false);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-[10px] font-black shadow-md transition-all flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" /> Assign
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setActiveCharacter(char)}
                            className={`px-2 py-0.5 rounded text-[10px] font-black transition-all ${
                              isHero
                                ? "bg-cyan-500 text-slate-950 font-black shadow-sm"
                                : "bg-slate-800 hover:bg-cyan-600/30 text-slate-300 hover:text-cyan-300 border border-slate-700"
                            }`}
                          >
                            {isHero ? "✓ HERO" : "Set Hero"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setCompanionCharacter(isCoStar ? null : char)}
                            className={`px-2 py-0.5 rounded text-[10px] font-black transition-all ${
                              isCoStar
                                ? "bg-purple-500 text-white font-black shadow-sm"
                                : "bg-slate-800 hover:bg-purple-600/30 text-slate-300 hover:text-purple-300 border border-slate-700"
                            }`}
                          >
                            {isCoStar ? "✓ CO-STAR" : "+ Co-Star"}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Main Story Prompt / Screenplay Input */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> Storyline or Full Multi-Scene Screenplay
          </label>
          <span className="text-[11px] text-slate-400">
            {language === "ur"
              ? "Urdu Mode Active: English dialogue auto-translates to natural Urdu + Pakistani Urdu voices"
              : "Supports ### SCENE headers, **Visual:** cues, dialogue & Narrator lines"}
          </span>
        </div>

        {/* Quick Trial Script & Format Guide Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-cyan-400" />
              Trial Templates:
            </span>
            <button
              type="button"
              onClick={handleInsertTrialEnglish}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25 border border-cyan-500/30 transition-all shadow-sm"
              title="Insert 2-person English screenplay trial script"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              English Trial Script
            </button>
            <button
              type="button"
              onClick={handleInsertTrialUrdu}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border border-emerald-500/30 transition-all shadow-sm"
              title="Insert 2-person Urdu screenplay trial script"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              اردو نمونہ اسکرپٹ
            </button>
            <button
              type="button"
              onClick={handleCopyTemplate}
              className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 hover:text-white border border-slate-700 transition-all"
              title="Copy blank screenplay skeleton to clipboard"
            >
              {copiedTemplate ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <span>Copy Blank Skeleton</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowFormatGuide(!showFormatGuide)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-indigo-300 hover:text-indigo-200 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 transition-all cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Format Rules</span>
            {showFormatGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Collapsible Screenplay Format Guide Box */}
        {showFormatGuide && (
          <div className="p-4 rounded-xl bg-slate-950/95 border border-indigo-500/40 space-y-3 text-xs text-slate-300 animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" />
                Standard Studio Screenplay Pattern (Exact Format)
              </span>
              <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-bold">
                100% Studio Compliant
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1.5 font-mono text-[11px]">
                <div className="text-amber-400 font-bold font-sans text-xs">Standard Syntax Pattern:</div>
                <div className="text-slate-400"># Title: &lt;Movie Title&gt; <span className="text-slate-500 font-sans">(Never spoken aloud)</span></div>
                <div className="text-slate-400">### Scene 1: &lt;Scene Name&gt; <span className="text-slate-500 font-sans">(Scene header)</span></div>
                <div className="text-cyan-300">**Visual:** &lt;3D environment &amp; camera action description&gt;</div>
                <div className="text-emerald-300">**Ali:** &quot;Today the sun shines bright!&quot; <span className="text-slate-500 font-sans">(Voiced)</span></div>
                <div className="text-purple-300">**Sara:** &quot;Good morning! Let&#39;s explore together!&quot; <span className="text-slate-500 font-sans">(Voiced)</span></div>
              </div>

              <div className="space-y-1.5 text-[11px] text-slate-300 font-sans leading-relaxed">
                <div className="font-bold text-cyan-300">Key Rules for Best Quality:</div>
                <ul className="list-disc pl-4 space-y-1 text-slate-400">
                  <li><strong className="text-white">Title &amp; Scene Headers:</strong> Video titles and scene headers are purely production metadata and are <strong className="text-emerald-400">never read aloud</strong> by character voices.</li>
                  <li><strong className="text-white">Character Dialogue:</strong> Put spoken dialogue in quotation marks (e.g. <code className="text-cyan-300">**Name:** &quot;Speech&quot;</code>). The speaker&#39;s name is assigned to their 3D model with matching lip-sync.</li>
                  <li><strong className="text-white">Visual Environments:</strong> Include vivid descriptions in <code className="text-cyan-300">**Visual:**</code> to guide the 3D Disney/Pixar environment renderer (meadows, bridges, castles, lighting).</li>
                  <li><strong className="text-white">Urdu Support:</strong> In Urdu mode, you can write in Urdu script or English; dialogue will speak in natural Pakistani Urdu neural voices.</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        <textarea
          rows={5}
          value={storyPrompt}
          onChange={(e) => setStoryPrompt(e.target.value)}
          placeholder="Describe your 3D animated scene or paste a full screenplay (e.g. # RAPUNZEL & FLYNN RIDER)..."
          className="w-full bg-slate-950/90 border border-slate-800 rounded-xl p-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all resize-y shadow-inner"
        />

        {/* Automated Visual Environment & Screenplay Engine Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-950/75 border border-indigo-500/25">
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-cyan-200 font-semibold">
              <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>
                <strong className="text-white">Scenic Visuals Engine Active</strong>: The studio automatically analyzes scene descriptions to construct 3D environments, lighting moods, weather particles, and stage choreography.
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              ● Automated World Builder
            </span>
            <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
              16 Biomes Ready
            </span>
          </div>
        </div>

        {/* Quick Cast & Script Presets */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
            <Lightbulb className="w-3.5 h-3.5 text-amber-400" /> 1-Click Cast &amp; Scripts:
          </span>
          {STORY_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className="flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-indigo-600/30 text-slate-200 hover:text-cyan-200 border border-slate-700/70 hover:border-cyan-500/40 transition-all"
            >
              <span>{preset.label}</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-950/70 text-[9px] text-amber-300 font-bold">
                {preset.badge}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Production Controls Grid — Row 1: Format, Duration, Style, Scenario */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
        {/* Aspect Ratio Switcher */}
        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Monitor className="w-3.5 h-3.5 text-indigo-400" /> Video Size &amp; Shape
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAspectRatio("16:9")}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                aspectRatio === "16:9"
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                  : "bg-slate-900 text-slate-400 hover:text-slate-200"
              }`}
            >
              <Monitor className="w-3.5 h-3.5" /> 16:9 YouTube
            </button>
            <button
              type="button"
              onClick={() => setAspectRatio("9:16")}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                aspectRatio === "9:16"
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                  : "bg-slate-900 text-slate-400 hover:text-slate-200"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" /> 9:16 Shorts / Reels
            </button>
          </div>
        </div>

        {/* Duration Selector */}
        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-cyan-400" /> Video Length
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {[30, 60, 90].map((dur) => (
              <button
                key={dur}
                type="button"
                onClick={() => setTargetDuration(dur)}
                className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all ${
                  targetDuration === dur
                    ? "bg-cyan-600 text-slate-950 font-black shadow-md shadow-cyan-600/30"
                    : "bg-slate-900 text-slate-400 hover:text-slate-200"
                }`}
              >
                {dur}s
                <span className="block text-[9px] font-normal opacity-75">
                  {dur === 30 ? "3 scenes" : dur === 60 ? "5 scenes" : "7 scenes"}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 3D Visual Style Preset */}
        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-amber-400" /> Visual Look
          </label>
          <select
            value={stylePreset}
            onChange={(e) => setStylePreset(e.target.value as StylePresetType)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-medium"
          >
            <option value="3d_pixar">3D Disney Pixar Studio</option>
            <option value="disney_classic">Disney Fairytale Glow</option>
            <option value="cyber_sci_fi">Stylized Cyber Sci-Fi</option>
            <option value="fantasy_magic">Enchanted Starlight Fantasy</option>
            <option value="whimsical_clay">Tactile Toy &amp; Claymation</option>
          </select>
        </div>

        {/* Scenario & Interaction Mode */}
        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Clapperboard className="w-3.5 h-3.5 text-purple-400" /> Main Scene Activity
          </label>
          <select
            value={scenarioMode}
            onChange={(e) => setScenarioMode(e.target.value as ScenarioModeType)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-medium"
          >
            <option value="auto">Auto Multi-Scenario Story</option>
            <option value="walk_and_talk">Horizontal Walk &amp; Talk (Scrolling BG)</option>
            <option value="face_to_face">Face-to-Face Dialogue</option>
            <option value="sit_bench">Sit Together on Park Bench</option>
            <option value="play_slide">Play on Rainbow Park Slide</option>
            <option value="sleep_bed">Sleep Peacefully on Cozy Bed</option>
            <option value="hold_hands">Romantic Hold Hands Together</option>
            <option value="chase_play">Playful Chase &amp; Run</option>
            <option value="explore_duo">Side-by-Side Exploration</option>
            <option value="magic_rescue">Magic Teamwork Rescue</option>
            <option value="celebrate_together">Celebrate &amp; Dance Together</option>
            <option value="solo">Solo Hero Spotlight</option>
          </select>
        </div>
      </div>

      {/* Row 2: Voice Casting Deck (Hero + Co-Star + Narrator) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-cyan-500/20 space-y-1.5">
          <label className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
            <Mic className="w-3.5 h-3.5 text-cyan-400" /> Hero Voice ({activeCharacter?.name || "Hero"})
          </label>
          <select
            value={voiceId}
            onChange={(e) => setVoiceId(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-medium"
          >
            {voices.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.locale})
              </option>
            ))}
          </select>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-purple-500/20 space-y-1.5">
          <label className="text-xs font-semibold text-purple-300 flex items-center gap-1.5">
            <Mic className="w-3.5 h-3.5 text-purple-400" /> 2nd Character Voice ({companionCharacter?.name || "Optional"})
          </label>
          <select
            value={companionVoiceId}
            onChange={(e) => setCompanionVoiceId(e.target.value)}
            disabled={!companionCharacter}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-purple-100 focus:outline-none focus:border-purple-400 font-medium disabled:opacity-45"
          >
            {voices.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.locale})
              </option>
            ))}
          </select>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-amber-500/20 space-y-1.5">
          <label className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
            <Mic className="w-3.5 h-3.5 text-amber-400" /> Narrator Voice
          </label>
          <select
            value={narratorVoiceId}
            onChange={(e) => setNarratorVoiceId(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-amber-100 focus:outline-none focus:border-amber-400 font-medium"
          >
            {voices.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.locale})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Secondary Audio & Subtitle Options */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-800/60 text-xs text-slate-300">
        <div className="flex flex-wrap items-center gap-5">
          {/* Background Music */}
          <div className="flex items-center gap-2">
            <Music className="w-4 h-4 text-indigo-400" />
            <span className="font-semibold text-slate-300">Background Music:</span>
            <select
              value={backgroundMusic}
              onChange={(e) => setBackgroundMusic(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none"
            >
              <option value="pixar_wonder">Pixar Wonder (Studio Orchestral Strings & Marimba)</option>
              <option value="adventure_acoustic">Adventure Acoustic (Upbeat Guitar & Percussion)</option>
              <option value="fantasy_magic">Fantasy Magic (Ethereal Piano & Harp Swell)</option>
              <option value="calm_storybook">Calm Storybook (Gentle Lullaby Strings & Celesta)</option>
              <option value="playful_adventure">Playful Adventure (Classic Orchestral)</option>
              <option value="whimsical_fantasy">Whimsical Fantasy (Chimes & Magic)</option>
              <option value="cyberpunk_pulse">Cyberpunk Pulse (Synthwave)</option>
              <option value="none">None (Voices Only)</option>
            </select>
          </div>

          {/* Subtitles Toggle */}
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeSubtitles}
              onChange={(e) => setIncludeSubtitles(e.target.checked)}
              className="w-4 h-4 rounded text-cyan-500 focus:ring-0 bg-slate-950 border-slate-700"
            />
            <Captions className="w-4 h-4 text-amber-400" />
            <span className="font-semibold text-slate-300">Show Subtitles on Video</span>
          </label>
        </div>

        {/* Primary Action Button */}
        <button
          onClick={generateStoryboard}
          disabled={isGeneratingScript || !storyPrompt.trim()}
          className="flex items-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-extrabold bg-gradient-to-r from-indigo-500 via-indigo-600 to-cyan-500 text-white shadow-xl shadow-indigo-600/30 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
        >
          {isGeneratingScript ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              {aiVisualProgress || "Analyzing Screenplay Visuals & Assembling 3D Environments..."}
            </>
          ) : (
            <>
              <Clapperboard className="w-4 h-4 text-cyan-200" />
              🎬 Direct &amp; Build 3D Cartoon Production
            </>
          )}
        </button>
      </div>
    </div>
  );
};

