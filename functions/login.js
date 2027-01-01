import { nichtGefunden, teamLoginAn } from "../lib/teamlogin.js";

// Die Seite selbst ist public/login.html. Hier wird nur entschieden, ob es sie gerade gibt
export const onRequest = (context) => (teamLoginAn(context.env) ? context.next() : nichtGefunden(context));
