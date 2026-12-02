import { applyCaptionStyle } from '../shared/caption-style.js';
window.captionOverlay?.onCaption(data => {
  applyCaptionStyle(document.documentElement, data);
  document.querySelector('#original span').textContent = data.text;
  document.querySelector('#translated span').textContent = data.translation;
  document.getElementById('translated').hidden = !data.translation;
});
