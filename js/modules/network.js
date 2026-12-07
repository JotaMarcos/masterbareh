// Fundo vivo: rede de pontos conectados que flutuam e se ligam ao ponteiro, desenhada em
// <canvas> atrás do conteúdo, como neurônios: pulsos de luz percorrem as linhas, acendem o
// ponto de chegada e podem se ramificar para outros vizinhos, em cascata. Usa a cor de destaque do tema, pausa com a aba oculta e,
// quando o movimento está desligado, desenha um único quadro estático.
(function (namespace) {
  'use strict';

  const LINK_DISTANCE = 160;
  const POINTER_DISTANCE = 190;
  const PULSE_SPEED = 1.8; // pixels percorridos por quadro
  const PULSE_HOPS = 5; // quantos pontos um pulso visita antes de se apagar
  const GLOW_DECAY = 0.025;
  const BRANCH_CHANCE = 0.45; // chance de o neurônio disparar para mais vizinhos ao receber um pulso
  const MAX_BRANCHES = 2;

  function initNetwork(documentRef = document) {
    const canvas = documentRef.querySelector('[data-network]');
    if (!canvas || !canvas.getContext) return;
    const context = canvas.getContext('2d');
    const root = documentRef.documentElement;
    const pointer = { x: -9999, y: -9999 };
    let nodes = [];
    let pulses = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let tick = 0;
    let color = '0, 209, 194';

    const readColor = () => {
      const probe = getComputedStyle(root).getPropertyValue('--accent').trim();
      const match = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(probe);
      if (match) color = match.slice(1).map((hex) => parseInt(hex, 16)).join(', ');
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(110, Math.round((width * height) / 16000));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: 1 + Math.random() * 1.4,
        glow: 0,
        phase: Math.random() * Math.PI * 2,
      }));
      pulses = [];
    };

    // Pulsos de dados: percorrem uma linha, acendem o ponto de chegada e seguem para um vizinho.
    const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const neighbours = (node, exclude) => nodes.filter((other) => other !== node && other !== exclude && distanceBetween(node, other) < LINK_DISTANCE);
    const maxPulses = () => Math.max(8, Math.round(nodes.length / 3.5));
    const pulseCap = () => Math.round(maxPulses() * 1.8);

    const spawnPulse = (progress = 0) => {
      const from = pick(nodes);
      const options = from ? neighbours(from) : [];
      if (options.length) pulses.push({ from, to: pick(options), t: progress, hops: PULSE_HOPS });
    };

    const updatePulses = () => {
      if (pulses.length < maxPulses() && Math.random() < 0.12) spawnPulse();
      const fired = [];
      pulses = pulses.filter((pulse) => {
        const length = distanceBetween(pulse.from, pulse.to);
        if (length > LINK_DISTANCE * 1.4) return false; // a linha se desfez
        pulse.t += PULSE_SPEED / Math.max(length, 30);
        if (pulse.t < 1) return true;
        pulse.to.glow = 1;
        pulse.hops -= 1;
        const options = pulse.hops > 0 ? neighbours(pulse.to, pulse.from) : [];
        if (!options.length) return false;
        // Sinapse: além de seguir adiante, o pulso pode se ramificar para outros vizinhos.
        const others = options.slice().sort(() => Math.random() - 0.5);
        const next = others.shift();
        for (let b = 0; b < MAX_BRANCHES && others.length && Math.random() < BRANCH_CHANCE; b += 1) {
          if (pulses.length + fired.length >= pulseCap()) break;
          fired.push({ from: pulse.to, to: others.shift(), t: 0, hops: pulse.hops - 1 });
        }
        pulse.from = pulse.to;
        pulse.to = next;
        pulse.t = 0;
        return true;
      });
      pulses.push(...fired);
      nodes.forEach((node) => {
        node.glow = Math.max(0, node.glow - GLOW_DECAY);
      });
    };

    const drawPulses = () => {
      pulses.forEach(({ from, to, t }) => {
        const x = from.x + (to.x - from.x) * t;
        const y = from.y + (to.y - from.y) * t;
        context.strokeStyle = `rgba(${color}, 0.28)`;
        context.lineWidth = 1.2;
        context.beginPath();
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
        context.stroke();
        const tail = Math.max(0, t - 0.35);
        const trail = context.createLinearGradient(from.x + (to.x - from.x) * tail, from.y + (to.y - from.y) * tail, x, y);
        trail.addColorStop(0, `rgba(${color}, 0)`);
        trail.addColorStop(1, `rgba(${color}, 0.85)`);
        context.strokeStyle = trail;
        context.lineWidth = 1.6;
        context.beginPath();
        context.moveTo(from.x + (to.x - from.x) * tail, from.y + (to.y - from.y) * tail);
        context.lineTo(x, y);
        context.stroke();

        const halo = context.createRadialGradient(x, y, 0, x, y, 9);
        halo.addColorStop(0, `rgba(${color}, 0.9)`);
        halo.addColorStop(1, `rgba(${color}, 0)`);
        context.fillStyle = halo;
        context.beginPath();
        context.arc(x, y, 9, 0, Math.PI * 2);
        context.fill();
      });
      context.lineWidth = 1;
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const distance = Math.hypot(a.x - b.x, a.y - b.y);
          if (distance < LINK_DISTANCE) {
            context.strokeStyle = `rgba(${color}, ${(1 - distance / LINK_DISTANCE) * 0.22})`;
            context.lineWidth = 1;
            context.beginPath();
            context.moveTo(a.x, a.y);
            context.lineTo(b.x, b.y);
            context.stroke();
          }
        }
        const toPointer = Math.hypot(a.x - pointer.x, a.y - pointer.y);
        if (toPointer < POINTER_DISTANCE) {
          context.strokeStyle = `rgba(${color}, ${(1 - toPointer / POINTER_DISTANCE) * 0.5})`;
          context.beginPath();
          context.moveTo(a.x, a.y);
          context.lineTo(pointer.x, pointer.y);
          context.stroke();
        }
        // Ponto que acabou de receber um pulso: brilha e ganha um anel que se dissipa.
        const radius = a.r + Math.sin(tick * 0.03 + a.phase) * 0.45;
        if (a.glow > 0) {
          const halo = context.createRadialGradient(a.x, a.y, 0, a.x, a.y, 18);
          halo.addColorStop(0, `rgba(${color}, ${a.glow * 0.35})`);
          halo.addColorStop(1, `rgba(${color}, 0)`);
          context.fillStyle = halo;
          context.beginPath();
          context.arc(a.x, a.y, 18, 0, Math.PI * 2);
          context.fill();
          context.strokeStyle = `rgba(${color}, ${a.glow * 0.6})`;
          context.beginPath();
          context.arc(a.x, a.y, radius + 3 + (1 - a.glow) * 8, 0, Math.PI * 2);
          context.stroke();
        }
        context.fillStyle = `rgba(${color}, ${0.55 + a.glow * 0.45})`;
        context.beginPath();
        context.arc(a.x, a.y, Math.max(0.6, radius + a.glow * 1.5), 0, Math.PI * 2);
        context.fill();
      }
      drawPulses();
    };

    const step = () => {
      nodes.forEach((node) => {
        node.x += node.vx;
        node.y += node.vy;
        if (node.x < -20) node.x = width + 20;
        if (node.x > width + 20) node.x = -20;
        if (node.y < -20) node.y = height + 20;
        if (node.y > height + 20) node.y = -20;
      });
      tick += 1;
      updatePulses();
      draw();
      frame = requestAnimationFrame(step);
    };

    const isEnabled = () => root.classList.contains('motion-ok');

    const play = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      readColor();
      if (isEnabled() && !documentRef.hidden) {
        step();
        return;
      }
      // Quadro estático: alguns pulsos congelados no meio das linhas sugerem o fluxo de dados.
      if (!pulses.length) for (let i = 0; i < maxPulses(); i += 1) spawnPulse(0.2 + Math.random() * 0.6);
      draw();
    };

    window.addEventListener('resize', () => {
      resize();
      play();
    }, { passive: true });
    window.addEventListener('pointermove', (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    }, { passive: true });
    documentRef.addEventListener('pointerleave', () => {
      pointer.x = -9999;
      pointer.y = -9999;
    });
    documentRef.addEventListener('visibilitychange', play);
    documentRef.addEventListener('masterbareh:motion', play);
    // A cor acompanha a troca de tema (atributo data-theme no <html>).
    new MutationObserver(play).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    resize();
    play();
  }

  namespace.network = { initNetwork };
})(window.MasterBareh = window.MasterBareh || {});
