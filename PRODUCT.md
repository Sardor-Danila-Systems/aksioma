# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

The student and parent app is a separate native app (Expo, iOS and Android) that shares data and texts with the web part; native work follows the iOS/Android conventions of that app, not this web record.

## Stack

Same stack as the SDS gym product, confirmed by Danila on 2026-12-09: Next.js 16 + Tailwind 4 for the public site, the CRM and the API; Expo (native) for the app, shown through Expo Go first. Lenis, GSAP and React Bits on the web per Danila's standing rule. Shared TypeScript package for domain logic and RU/UZ texts.

## Users

- **Parents and teenagers in Samarkand** who visit the centre's site, mostly on a phone from Instagram or Telegram: want to know if the centre fits their level and goal (school maths, DTM, Milliy sertifikat, SAT, IELTS, CEFR), what it costs, when groups meet, and to book the free trial lesson.
- **Students and their parents** after enrolment: the reception adds them to the system, then they use the app (schedule, attendance, homework, test results, payments).
- **Staff on laptops**: the administrator handles requests, enrolment, payments and debts; teachers mark attendance, homework and test scores; the director watches money, groups and conversion.

## Product Purpose

An SDS product pitched to AKSIOMA Centre (aksioma-centre.uz), a real tutoring centre for maths and English in Samarkand: one system where the website brings trial-lesson requests, the CRM turns them into enrolled students and keeps payments and attendance in order, and the app shows parents what they pay for: attendance, homework and progress by tests. The current site is a one-page beta with an in-house staff login; this demo has to read as the obvious upgrade.

## Positioning

The centre's own method is the product story: "start with diagnostics, teach by our own programme, track progress by test results". The site lets a visitor take a short diagnostic before booking; the result lands in the CRM with the request; teachers record tests; parents see the progress curve in the app. Three parts, one live system.

## Operating Context

- Reception: laptop, phone calls and Telegram to reach leads, cash, card and Payme/Click payments, monthly fees per group.
- Teachers: mark attendance and scores during or right after a two-hour lesson, often from a phone.
- Parents: phones, Russian or Uzbek, want a short answer: was my child there, how did the test go, what do I owe.
- Demo context: Danila shows the product to the centre's owner in person (laptop for site and CRM, his phone with Expo Go for the app).

## Capabilities and Constraints

- Site: directions (maths, English, exam prep), short online diagnostic, trial-lesson booking, prices, groups with free seats, teachers, how studying works, parent app, location and contacts. RU and UZ.
- CRM: requests pipeline with diagnostic results, students with the centre's anketa fields (student, school, grade, parent), groups and timetable, attendance journal, tests and scores, monthly billing and debts, analytics for the director.
- App: login by phone with a one-time code (SMS simulated), child switcher for parents, schedule, attendance, homework, test results and progress, monthly payment (Payme/Click simulated), profile.
- No real SMS gateway or payment provider in the demo; simulated and labelled as such.

## Brand Commitments

- Real brand: AKSIOMA Centre, "Mathematics and English", Samarkand. Logo mark of two rounded red triangles, black and white wordmark, red as the brand colour (their site's theme colour is burgundy #941e2b). Keep the name, mark and red; everything else is ours to raise.
- Real facts from their site: address (ул. Мухаммада Аль-Хорезми, 115А, БЦ «ЭлХолдинг», 3 этаж, офис 304; landmarks: бывший завод «Кинап», Табака 24, перекрёсток Tenge Bank), phone +998 91 264-56-56, Telegram @AksiomA_centre, Instagram @aksioma_math, hours Mon–Sat 10:00–18:00 with a 12:30–13:30 break, prices 420 000 (up to grade 8), 600 000 (grade 9+ and applicants), SAT Math & English 1 100 000 (was 1 200 000) per month, 3 lessons a week, 2 hours each, up to 12 students per group, first trial lesson free, exams SAT Math, SAT English, DTM, IELTS, CEFR, Milliy sertifikat.
- Danila's taste rules: light, airy interfaces; rounded photo cards; pill buttons in sentence case with a live arrow; no "AI slop" blocks (numbered feature grids, eyebrow chips, sparkles, fake dashboards in the hero, marketing headlines); short plain texts; no purple gradients.

## Evidence on Hand

Only what their site states (above). Teachers, student names, results, photos and reviews in the demo are placeholders and must be listed for replacement; no real results, student counts or awards may be claimed on their behalf.

## Product Principles

1. A parent understands in ten seconds what the centre teaches, what it costs and how to try it.
2. Every request is visible and owned: nothing from the site or the app gets lost.
3. Parents see the truth: attendance, scores and payments as the teacher and the desk record them.
4. Teachers and the desk work in seconds; frequent actions never animate.

## Accessibility & Inclusion

WCAG 2.2 AA contrast and keyboard access on the web; large touch targets in the app; Russian and Uzbek texts of different lengths must fit without truncation.
