---
name: trickat-documentary
description: Generate an Arabic historical documentary MP4 from a public article URL with Hermes Video Studio. Use for اعمل وثائقي من الرابط, turn this article into a film, a documentary storyboard for review, or downloading a completed Studio render.
---

# Turn an article into a documentary

Use this skill for a public **source article** and a configured Hermes Video Studio installation. The Studio address belongs in STUDIO_URL. The article URL is the content input. Use the caller's configured STUDIO_TOKEN from the execution environment. A review generates a storyboard; a render also uses narration and produces a vertical MP4 with subtitles.

1. Follow the user's language, duration, and review preference. Defaults are Arabic and 60 seconds. Use the public URL the user identified as the source. For a series, use the specific episode's source article. If they provide only the software repository while asking for a film on another subject, request the article or use an explicitly named prior source.
2. Run the bundled Python script from a writable project directory, using its absolute location relative to this SKILL.md. It submits one job, watches that job through completion, then downloads the video and subtitles. It reuses identical existing Studio projects. Keep the token in the environment. If the configured Studio is unreachable, report the connection error and give the dashboard settings.
3. By default the article supplies the facts. Maps and silent-film inserts are drawn. Set --source-images only when the user gives permission to use photographs from the article. The director creates 2–3 named location arrows, 3–5 chronological milestones when the article supports them, two symbolic inserts followed by intertitles, dates, counters, and a closing thesis. Keep any source omissions visible during review.
4. Return the local MP4 and SRT to the user. Report review, completion or failure accurately. A timed-out job can still be running. Resume with --project ID. Avoid resubmitting a job after an uncertain network response.

```bash
python3 /path/to/trickat-documentary/scripts/from_url.py "https://example.org/history/article" --language ar --duration 60 --output ./documentary.mp4
```

Use --review to stop after writing, and --project ID to retrieve the completed edit after the owner renders it. Supported languages are ar, darija, en and fr. In the dashboard choose **Trickat documentary**, paste the same article and select the voice language.

When invoked from Hermes, use the same Studio client. The Studio worker calls the configured Hermes director (for example NVIDIA Nemotron), ElevenLabs voices the approved narration, and Remotion renders the React scenes. Model selection belongs to the worker or gateway profile. Keep provider credentials there.

Arabic command for Hermes: «استخدم trickat-documentary وحوّل [رابط المقال] لوثائقي عربي مدته دقيقة. ارسم الخريطة والمشهدين الصامتين، وزامِن العناوين مع التعليق الصوتي، وسلّمني الفيديو والترجمة.»
