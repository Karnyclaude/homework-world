// The characters. To add one: write heroes/<id>.js like pun.js and put it in this list.
import pun from './pun.js';
import paen from './paen.js';
import prize from './prize.js';
import jai from './jai.js';
import yong from './yong.js';
import thun from './thun.js';
import ari from './ari.js';
import xinn from './xinn.js';
import nn from './nn.js';
import krit from './krit.js';
import alex from './alex.js';
import pan from './pan.js';
import namo from './namo.js';
import karn, { karnx } from './karn.js';
import brum from './brum.js';
export const HEROES = [pun, paen, prize, jai, yong, thun, ari, xinn, nn, krit, alex, pan, namo, karn, karnx, brum];
export const hero = id => HEROES.find(h => h.id === id && h.ready) || pun;
