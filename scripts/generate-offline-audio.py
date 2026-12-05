#!/usr/bin/env python3
"""Generate 100NI's synthetic English audio starter pack. Requires eSpeak and FFmpeg. Includes every daily Word of the Day entry."""
from pathlib import Path
import json, re, shutil, subprocess, tempfile

CLIPS = {
"daily-help":"Could you help me, please?","daily-get-back":"I'll get back to you.","daily-check":"Let me check.","daily-appreciate":"I appreciate your help.","daily-explain":"Could you explain that again?","word-confident":"Confident.",
"word-reliable":"Reliable.",
"word-improve":"Improve.",
"word-appreciate":"Appreciate.",
"word-available":"Available.",
"word-convenient":"Convenient.",
"word-hesitate":"Hesitate.",
"word-opportunity":"Opportunity.",
"word-patient":"Patient.",
"word-schedule":"Schedule.",
"word-comfortable":"Comfortable.",
"word-recommend":"Recommend.","home-i-agree":"I agree.",
"listen-work":"Good morning, Ravi. Are you free for a minute? I need your help with the delivery schedule for today.",
"listen-store":"Excuse me. Could you tell me where the milk is? I checked the drinks section, but I cannot find it.",
"listen-appointment":"Hello, I would like to book an appointment for Friday afternoon. Do you have anything available after 2 PM?",
"listen-travel":"Excuse me. Could you tell me how to get to the train station? Should I turn left at the next street?",
"listen-phone":"Hi, this is Daniel from the office. The meeting has moved to 3 PM. Could you let Priya know?",
"listen-restaurant":"Could I have a chicken sandwich and a glass of water, please? No onions, if possible. Is that okay?",
"listen-neighbour":"Hello! I am your new neighbour from apartment 204. We moved in yesterday. Please let me know if the music is ever too loud.",
"listen-meeting":"Before we finish, let's review the tasks. Maya will prepare the report, I will contact the supplier, and we will meet again on Thursday.",
"story-first-1":"Ravi started a new job on Monday.","story-first-2":"He felt a little nervous, but his manager welcomed him.","story-first-3":"A colleague showed him where everything was.","story-first-4":"By the end of the day, Ravi felt more confident.",
"story-neighbour-1":"Meena saw her neighbour carrying two heavy bags.","story-neighbour-2":"She walked over and asked, “Would you like some help?”","story-neighbour-3":"Her neighbour smiled and gave her one bag.","story-neighbour-4":"They talked for a few minutes and became friends.",
"story-bus-1":"Aman arrived at the bus stop early.","story-bus-2":"He checked the number on the front of the bus.","story-bus-3":"He asked the driver, “Does this bus go downtown?”","story-bus-4":"The driver said yes and told him the fare.","story-bus-5":"Aman paid and found a seat near the window.",
"story-grocery-1":"Neha went to the grocery store after work.","story-grocery-2":"She needed milk, bread and some apples.","story-grocery-3":"She checked the price of the apples before choosing them.","story-grocery-4":"At the checkout, she asked for a paper bag.","story-grocery-5":"She thanked the cashier and went home.",
"story-habit-1":"Every morning, Kabir learns five new English words.","story-habit-2":"He writes one sentence with each word.","story-habit-3":"On his way to work, he listens to a short English conversation.","story-habit-4":"At first, speaking feels difficult.","story-habit-5":"After a few weeks, he notices that he speaks more confidently.",
"story-customer-1":"Sara works at the customer service desk.","story-customer-2":"A customer asks where to return an item.","story-customer-3":"Sara explains the return process step by step.","story-customer-4":"The customer asks whether a receipt is required.","story-customer-5":"Sara confirms that the receipt will make the process easier.",
"story-first-all":"Ravi started a new job on Monday. He felt a little nervous, but his manager welcomed him. A colleague showed him where everything was. By the end of the day, Ravi felt more confident.",
"story-neighbour-all":"Meena saw her neighbour carrying two heavy bags. She walked over and asked, “Would you like some help?” Her neighbour smiled and gave her one bag. They talked for a few minutes and became friends.",
"story-bus-all":"Aman arrived at the bus stop early. He checked the number on the front of the bus. He asked the driver, “Does this bus go downtown?” The driver said yes and told him the fare. Aman paid and found a seat near the window.",
"story-grocery-all":"Neha went to the grocery store after work. She needed milk, bread and some apples. She checked the price of the apples before choosing them. At the checkout, she asked for a paper bag. She thanked the cashier and went home.",
"story-habit-all":"Every morning, Kabir learns five new English words. He writes one sentence with each word. On his way to work, he listens to a short English conversation. At first, speaking feels difficult. After a few weeks, he notices that he speaks more confidently.",
"story-customer-all":"Sara works at the customer service desk. A customer asks where to return an item. Sara explains the return process step by step. The customer asks whether a receipt is required. Sara confirms that the receipt will make the process easier.",
"lesson-i-drink-water":"I drink water.","lesson-he-plays-cricket":"He plays cricket.","lesson-we-learn-english":"We learn English.","lesson-i-eat-food":"I eat food.","lesson-they-wait-bus":"They wait for the bus.","lesson-i-am-happy":"I am happy.","lesson-she-at-home":"She is at home.","lesson-they-ready":"They are ready.","lesson-where-are-you":"Where are you?","lesson-who-is-he":"Who is he?","lesson-how-are-you":"How are you?"
}

def normalise(text):
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9]+", " ", text.lower())).strip()

def main():
    if not shutil.which("espeak") or not shutil.which("ffmpeg"):
        raise SystemExit("Install espeak and ffmpeg before generating audio.")
    root = Path(__file__).resolve().parents[1]
    audio_dir = root / "audio"
    audio_dir.mkdir(exist_ok=True)
    manifest = {}
    with tempfile.TemporaryDirectory() as temp_dir:
        temp = Path(temp_dir)
        for clip_id, phrase in CLIPS.items():
            wav = temp / (clip_id + ".wav")
            mp3 = audio_dir / (clip_id + ".mp3")
            subprocess.run(["espeak","-v","en-us","-s","145","-p","48","-a","170","-w",str(wav),phrase],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
            subprocess.run(["ffmpeg","-y","-loglevel","error","-i",str(wav),"-codec:a","libmp3lame","-b:a","48k","-ar","22050","-ac","1",str(mp3)],check=True)
            manifest[normalise(phrase)] = "./audio/" + mp3.name
    (audio_dir / "manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    library = "// Generated by scripts/generate-offline-audio.py; synthetic US-English voice.\n(function(){const clips="+json.dumps(manifest,ensure_ascii=False,separators=(",",":"))+";function normalise(text){return String(text||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\\s+/g,' ');}window.OfflineAudioLibrary={find(text){return clips[normalise(text)]||null;},get count(){return Object.keys(clips).length;}};})();\n"
    (root / "audio-library.js").write_text(library,encoding="utf-8")
    (audio_dir / "README.md").write_text("# 100NI offline audio starter pack\n\nThis first-wave pack covers selected daily phrases, the six current short stories, eight listening exercises, the Word of the Day and examples from the first beginner lessons. The voice is computer-generated US English, not a human recording. Small mono MP3 files are precached after the app's first successful online load. Rebuild with Python 3, eSpeak and FFmpeg by running scripts/generate-offline-audio.py.\n",encoding="utf-8")
    print("Generated",len(manifest),"audio clips; total bytes:",sum(p.stat().st_size for p in audio_dir.glob("*.mp3")))

if __name__ == "__main__":
    main()
