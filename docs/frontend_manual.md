# Frontend Manual

**Version:** 0.2 (calendars and API agreement clarified)

> This document was created from the text supplied for v0.2; no earlier versioned
> Frontend Manual exists in the repository (see `docs/OPEN_QUESTIONS.md`).

## 3. API agreement

PATCH /api/students/:id/status requires reason. Students have dob_is_estimated (boolean). Validation errors return status 400 with data: null and an errors list of { field, message }.

## 4. Calendars

The Hijri calendar is Umm al-Qura (islamic-umalqura). It is calculated, so it can differ by one day from local moon sighting; it is used for display and entry only. Afaan Oromo month names for the Ethiopian calendar, in order from Meskerem to Pagume: Fulbaana, Onkoloolessa, Sadaasa, Muddee, Amajjii, Guraandhala, Bitootessa, Ebla, Caamsaa, Waxabajjii, Adoolessa, Hagayya, Qaaqmee (Pagume spelling to be confirmed by a native speaker).

## 5. Change Log

| Version | Date | Change |
| :---: | :--- | :--- |
| **0.2** | December 20, 2026 | Documented the Umm al-Qura display calendar, confirmed Oromo Ethiopian month names, and the status-reason / dob_is_estimated / validation-error API agreement. |
