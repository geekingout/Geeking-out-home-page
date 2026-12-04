import './fonts.css';
import { mountSite } from './site.js';
import { mountHero } from './hero.js';
import './dark-theme.css';
import './day-theme.css';
import { mountTheme } from './theme.js';
import { mountBeacon } from './beacon.js';
import './studio.css';
import './game-shell.css';

mountSite();
mountTheme();
mountHero();
mountBeacon();
const stage=document.querySelector('.world-stage');
if(stage)stage.dataset.suspended=String(Boolean(document.documentElement.dataset.worldPanel));
