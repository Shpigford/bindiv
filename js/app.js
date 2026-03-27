import { STLExporter } from 'three/addons/exporters/STLExporter.js';
import { Viewer } from './viewer.js';
import { createDividerMesh } from './geometry.js';

const MAX_BED_SIZE = 256; // Bambu X1C bed
const STORAGE_KEY = 'bindiv_params';

let viewer;
let updateQueued = false;

function saveParams() {
  const params = getParams();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(params));
}

function loadParams() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return;

    // Restore divider type
    const radio = document.querySelector(`input[name="dividerType"][value="${saved.type}"]`);
    if (radio) radio.checked = true;

    // Restore inputs
    if (saved.width) document.getElementById('width').value = saved.width;
    if (saved.height) document.getElementById('height').value = saved.height;
    if (saved.thickness) document.getElementById('thickness').value = saved.thickness;
    if (saved.cornerRadius != null) {
      document.getElementById('cornerRadius').value = saved.cornerRadius;
      document.getElementById('cornerRadius').parentElement.querySelector('.range-value').textContent = saved.cornerRadius + 'mm';
    }
    if (saved.clearance != null) {
      document.getElementById('clearance').value = saved.clearance;
      document.getElementById('clearance').parentElement.querySelector('.range-value').textContent = saved.clearance + 'mm';
    }
  } catch (e) {
    // Ignore corrupt storage
  }
}

function getType() {
  return document.querySelector('input[name="dividerType"]:checked').value;
}

function updateWidthLabel() {
  document.getElementById('widthLabel').textContent =
    getType() === 'length' ? 'Length (mm)' : 'Width (mm)';
}

function init() {
  const container = document.getElementById('viewer');
  viewer = new Viewer(container);

  // Wire up divider type toggle
  document.querySelectorAll('input[name="dividerType"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      updateWidthLabel();
      queueUpdate(true);
    });
  });

  // Wire up all inputs for live update
  const inputs = document.querySelectorAll('#controls input');
  inputs.forEach((input) => {
    input.addEventListener('input', () => {
      if (input.type === 'range') {
        const display = input.parentElement.querySelector('.range-value');
        if (display) display.textContent = input.value + 'mm';
      }
      queueUpdate(false);
    });
  });

  // Download button
  document.getElementById('downloadBtn').addEventListener('click', downloadSTL);

  // Restore saved params, then render
  loadParams();
  updateWidthLabel();
  queueUpdate(true);
}

function getParams() {
  return {
    type: getType(),
    width: parseFloat(document.getElementById('width').value) || 87,
    height: parseFloat(document.getElementById('height').value) || 65,
    thickness: parseFloat(document.getElementById('thickness').value) || 3.3,
    cornerRadius: parseFloat(document.getElementById('cornerRadius').value) || 5,
    clearance: parseFloat(document.getElementById('clearance').value) || 0.3,
  };
}

function queueUpdate(fitCamera) {
  if (updateQueued) return;
  updateQueued = true;
  requestAnimationFrame(() => {
    updateQueued = false;
    updateGeometry(fitCamera);
  });
}

function updateGeometry(fitCamera) {
  const params = getParams();
  saveParams();
  const mesh = createDividerMesh(params);
  viewer.setMesh(mesh);

  if (fitCamera) {
    viewer.fitCamera();
  }

  const w = params.width - params.clearance * 2;
  const h = params.height - params.clearance;
  document.getElementById('dimDisplay').textContent =
    `${w.toFixed(1)} x ${h.toFixed(1)} x ${params.thickness.toFixed(1)} mm`;

  const warning = document.getElementById('warning');
  if (w > MAX_BED_SIZE || h > MAX_BED_SIZE) {
    warning.textContent = `Warning: Exceeds Bambu X1C bed (${MAX_BED_SIZE}mm). You may need to split or rotate.`;
    warning.style.display = 'block';
  } else {
    warning.style.display = 'none';
  }
}

function downloadSTL() {
  if (!viewer.mesh) return;
  // Export from a clean mesh without the viewer's display rotation,
  // so it imports flat on the build plate in Bambu Studio.
  const exportMesh = viewer.mesh.clone();
  exportMesh.rotation.set(0, 0, 0);
  exportMesh.position.set(0, 0, 0);
  exportMesh.updateMatrixWorld(true);
  const exporter = new STLExporter();
  const buffer = exporter.parse(exportMesh, { binary: true });
  const blob = new Blob([buffer], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);

  const params = getParams();
  const typeTag = params.type === 'length' ? 'length' : 'width';
  const filename = `akrobin-${typeTag}-divider-${params.width}x${params.height}x${params.thickness}mm.stl`;

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

document.addEventListener('DOMContentLoaded', init);
