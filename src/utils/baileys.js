'use strict';

let baileysPromise = null;

function loadBaileys() {
  if (!baileysPromise) {
    baileysPromise = import('@whiskeysockets/baileys');
  }
  return baileysPromise;
}

module.exports = {
  loadBaileys,
};
