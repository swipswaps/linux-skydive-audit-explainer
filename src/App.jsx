import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Chip,
  Container,
  Paper,
  Slider,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography
} from '@mui/material';
import * as d3 from 'd3';
import * as THREE from 'three';

/*
 * Rubric note: rubricWeight is a user-adjustable rubric score (0-100) for
 * visual comparison and threshold filtering, not an empirical benchmark.
 */
const REPO_AUDITS = [
  {
    id: 'freefall',
    name: 'freefall',
    rubricWeight: 65,
    summary: 'Python brain + Swift client; dual-brain fast/streaming loop, MCP server, Escx2 stop, and BYO/local models.',
    macosPrimitives: 'ScreenCaptureKit frame diffing, macOS Accessibility controls, Keychain, Escx2 global stop',
    linuxEquivalents: 'xdg-desktop-portal + PipeWire (or X11 XDamage), AT-SPI2 + ydotool/libei, evdev hotkey',
    linuxCode: [
      '# Probe AT-SPI2 desktop accessibility tree and Wayland session vars',
      'python3 -c "import pyatspi; d=pyatspi.Registry.getDesktop(0); print(d.name, d.childCount)"',
      'env | grep -E "XDG_SESSION_TYPE|WAYLAND_DISPLAY|DISPLAY"'
    ].join('\n')
  },
  {
    id: 'altitude',
    name: 'altitude',
    rubricWeight: 50,
    summary: 'macOS Swift assistant with overlay arrows/checklists, CLI delegation (Claude Code / Codex), Whisper, and Kokoro.',
    macosPrimitives: 'NSWindow/CoreGraphics screen overlay arrows, macOS Accessibility, Apple MLX',
    linuxEquivalents: 'GTK4 Layer Shell / X11 override-redirect overlay, Ollama/llama.cpp, whisper.cpp + Kokoro',
    linuxCode: [
      '# Run local vision/text inference via Ollama and transcribe audio via whisper.cpp',
      'ollama run qwen3-vl:4b "Locate the submit button coordinates in the screenshot"',
      'whisper-cli -m models/ggml-base.en.bin -f voice_prompt.wav --no-timestamps'
    ].join('\n')
  },
  {
    id: 'localdive',
    name: 'localdive',
    rubricWeight: 90,
    summary: 'Cross-platform Python offline voice + screen agent using accessibility tree first, Deixis grounding, Moonshine, and VoxCPM.',
    macosPrimitives: 'macOS Accessibility UI inspection + local speech/vision models',
    linuxEquivalents: 'Linux AT-SPI2 + Deixis visual fallback + Moonshine STT + VoxCPM TTS + MCP server',
    linuxCode: [
      '# Install localdive and verify local runtime health on Linux',
      'uv tool install --python 3.12 "localdive[all] @ https://localdive.org/downloads/localdive-0.1.0-py3-none-any.whl"',
      'localdive doctor && localdive up'
    ].join('\n')
  },
  {
    id: 'opendive',
    name: 'opendive',
    rubricWeight: 85,
    summary: 'TypeScript/Electron voice + screen agent targeting Linux GNOME Wayland with AppImage x64 and optional local whisper.cpp.',
    macosPrimitives: 'Electron desktopCapturer + native pointer/keyboard injection + cursor overlay',
    linuxEquivalents: 'GNOME RemoteDesktop / PipeWire portal + whisper.cpp local STT + ydotoold/wlrctl input',
    linuxCode: [
      '# Launch Opendive from source on Linux and verify PipeWire/portal media stream',
      'git clone https://github.com/BOT-HARI-01/opendive.git && cd opendive',
      'npm install && cp .env.example .env && npm start'
    ].join('\n')
  },
  {
    id: 'openskydive',
    name: 'OpenSkydive',
    rubricWeight: 45,
    summary: 'Safety-gated macOS Swift agent featuring Practice mode (no permissions) and Review mode (Allow once confirmation).',
    macosPrimitives: 'macOS native UI capture/action + Apple Intelligence / MLX Qwen3 4B',
    linuxEquivalents: 'Dry-run/Practice state machine + explicit CLI/GUI confirmation gate + Ollama / CUDA Dexter-1',
    linuxCode: [
      '# Serve local vision-language model via llama.cpp server for safety-gated dry-run planning',
      'llama-server -m qwen3-vl-4b-q4_k_m.gguf --host 127.0.0.1 --port 8080 -c 4096'
    ].join('\n')
  }
];

const FEATURE_MAPPINGS = [
  {
    id: 'capture-stream',
    name: 'Changed-Frame Screen Capture',
    rubricWeight: 82,
    summary: 'Send only changed frames or app-scoped windows rather than continuous full-screen video.',
    macosPrimitives: 'ScreenCaptureKit + per-app exclusion (--exclude-app / Private mode)',
    linuxEquivalents: 'xdg-desktop-portal ScreenCast + PipeWire / GStreamer on Wayland; XDamage/MIT-SHM on X11',
    linuxCode: [
      '# Inspect PipeWire nodes and active screen-cast streams on Linux',
      'pw-cli ls Node | grep -E "node.name|media.class"'
    ].join('\n')
  },
  {
    id: 'grounding-input',
    name: 'Accessibility Tree + Pointer/Key Actuation',
    rubricWeight: 90,
    summary: 'Query semantic UI controls first; fall back to visual grounding and bounded pointer/key events.',
    macosPrimitives: 'AXUIElement tree queries + CGEvent synthetic clicks/keys',
    linuxEquivalents: 'AT-SPI2 (pyatspi / busctl) for semantic widgets + ydotool / libei / xdotool for input',
    linuxCode: [
      '# Send synthetic key or pointer events via ydotool on Linux',
      'ydotool key 1:1 && ydotool mousemove --absolute -x 420 -y 280'
    ].join('\n')
  },
  {
    id: 'voice-bargein',
    name: 'Local STT / TTS & Barge-In / Interrupt',
    rubricWeight: 86,
    summary: 'Transcribe speech locally (Moonshine, whisper.cpp), synthesize replies (VoxCPM, Kokoro), and allow instant interrupt.',
    macosPrimitives: 'AVAudioEngine + on-device Whisper/Kokoro + Escx2 interrupt',
    linuxEquivalents: 'PipeWire/ALSA capture + Moonshine / whisper.cpp + VoxCPM / Kokoro + evdev/hotkey cancel',
    linuxCode: [
      '# Capture 16 kHz mono WAV via PipeWire pw-record and transcribe with whisper.cpp',
      'pw-record --rate 16000 --channels 1 /tmp/cmd.wav && whisper-cli -m /tmp/ggml-tiny.en.bin -f /tmp/cmd.wav'
    ].join('\n')
  }
];

export default function App() {
  const [viewMode, setViewMode] = useState('repos');
  const [threshold, setThreshold] = useState(50);
  const [selectedId, setSelectedId] = useState('localdive');

  const svgRef = useRef(null);
  const hostRef = useRef(null);
  const sceneRef = useRef(null);

  const items = viewMode === 'repos' ? REPO_AUDITS : FEATURE_MAPPINGS;
  const barCount = items.length;

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) || items[0],
    [items, selectedId]
  );

  useEffect(() => {
    if (!items.some((item) => item.id === selectedId) && items[0]) {
      setSelectedId(items[0].id);
    }
  }, [items, selectedId]);

  useEffect(() => {
    const svgNode = svgRef.current;
    if (!svgNode) return;

    const width = 580;
    const height = 210;
    const margin = { top: 18, right: 16, bottom: 32, left: 48 };

    const x = d3
      .scaleBand()
      .domain(items.map((d) => d.id))
      .range([margin.left, width - margin.right])
      .padding(0.24);

    const y = d3
      .scaleLinear()
      .domain([0, 100])
      .range([height - margin.bottom, margin.top]);

    const svg = d3.select(svgNode);
    svg.selectAll('*').remove();
    svg.attr('viewBox', `0 0 ${width} ${height}`);

    svg
      .selectAll('rect')
      .data(items)
      .join('rect')
      .attr('x', (d) => x(d.id))
      .attr('y', (d) => y(d.rubricWeight))
      .attr('width', x.bandwidth())
      .attr('height', (d) => Math.max(0, height - margin.bottom - y(d.rubricWeight)))
      .attr('rx', 4)
      .attr('fill', (d) => {
        if (d.id === selectedItem.id) return '#ffb74d';
        return d.rubricWeight >= threshold ? '#4fc3f7' : '#546e7a';
      })
      .style('cursor', 'pointer')
      .on('click', (_, d) => setSelectedId(d.id));

    svg
      .append('line')
      .attr('x1', margin.left)
      .attr('x2', width - margin.right)
      .attr('y1', y(threshold))
      .attr('y2', y(threshold))
      .attr('stroke', '#ffb74d')
      .attr('stroke-dasharray', '4 4');

    svg
      .append('g')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).tickFormat((id) => items.find((d) => d.id === id)?.name || id));

    svg
      .append('g')
      .attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(5));
  }, [items, threshold, selectedItem]);

  useEffect(() => {
    const mount = hostRef.current;
    if (!mount) return;

    const getSize = () => ({
      w: Math.max(280, mount.clientWidth || 580),
      h: 240
    });

    const dims = getSize();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, dims.w / dims.h, 0.1, 100);
    camera.position.set(0, 2.8, 7.2);
    camera.lookAt(0, 1.1, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(dims.w, dims.h);
    mount.replaceChildren(renderer.domElement);

    const light = new THREE.DirectionalLight(0xffffff, 1.5);
    light.position.set(4, 6, 4);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0x4a4a4a));

    const meshes = Array.from({ length: barCount }, (_, idx) => {
      const geo = new THREE.BoxGeometry(0.72, 1.0, 0.72);
      const mat = new THREE.MeshStandardMaterial({ color: 0x4fc3f7 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((idx - (barCount - 1) / 2) * 1.25, 0.5, 0);
      scene.add(mesh);
      return { geo, mat, mesh };
    });

    sceneRef.current = { renderer, camera, meshes, getSize };

    const onResize = () => {
      const next = getSize();
      camera.aspect = next.w / next.h;
      camera.updateProjectionMatrix();
      renderer.setSize(next.w, next.h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const renderLoop = () => {
      meshes.forEach(({ mesh }) => {
        mesh.rotation.y += 0.005;
      });
      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(renderLoop);
    };
    renderLoop();

    return () => {
      window.removeEventListener('resize', onResize);
      window.cancelAnimationFrame(rafId);
      meshes.forEach(({ geo, mat }) => {
        geo.dispose();
        mat.dispose();
      });
      renderer.dispose();
      sceneRef.current = null;
    };
  }, [barCount]);

  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    ctx.meshes.forEach(({ mesh, mat }, idx) => {
      const entry = items[idx];
      if (!entry) return;
      const h = Math.max(0.25, (entry.rubricWeight / 100) * 2.4);
      mesh.scale.set(1, h, 1);
      mesh.position.y = h / 2;
      if (entry.id === selectedItem.id) {
        mat.color.setHex(0xffb74d);
      } else if (entry.rubricWeight >= threshold) {
        mat.color.setHex(0x4fc3f7);
      } else {
        mat.color.setHex(0x546e7a);
      }
    });
  }, [items, threshold, selectedItem]);

  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      <Paper sx={{ p: 3 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2} sx={{ mb: 2 }}>
          <Typography variant="h6">Linux Skydive Audit Explainer</Typography>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={viewMode}
            onChange={(_, val) => {
              if (val) setViewMode(val);
            }}
          >
            <ToggleButton value="repos">5 Repositories</ToggleButton>
            <ToggleButton value="features">Feature Substitutes</ToggleButton>
          </ToggleButtonGroup>
        </Stack>

        <Alert severity="info" sx={{ mb: 2 }}>
          Rubric weights (0-100) are interactive filters, not empirical benchmarks. Linux commands below are illustrative CLI equivalents for Linux environments.
        </Alert>

        <Typography variant="body2" gutterBottom>
          Rubric Threshold: {threshold}%
        </Typography>
        <Slider
          min={20}
          max={95}
          step={5}
          value={threshold}
          onChange={(_, val) => setThreshold(Number(val))}
        />

        <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ my: 1.5 }}>
          {items.map((item) => (
            <Chip
              key={item.id}
              label={`${item.name}: ${item.rubricWeight}%`}
              color={item.id === selectedItem.id ? 'warning' : 'default'}
              onClick={() => setSelectedId(item.id)}
            />
          ))}
        </Stack>

        <Stack spacing={0.75} sx={{ mb: 2 }}>
          <Typography variant="subtitle1">{selectedItem.name}</Typography>
          <Typography variant="body2">{selectedItem.summary}</Typography>
          <Typography variant="body2">macOS Primitives: {selectedItem.macosPrimitives}</Typography>
          <Typography variant="body2" color="secondary.main">
            Linux Equivalents & Components: {selectedItem.linuxEquivalents}
          </Typography>
          <Box
            component="pre"
            sx={{
              p: 1.5,
              borderRadius: 1,
              bgcolor: 'grey.900',
              overflowX: 'auto',
              fontSize: '0.8rem',
              m: 0
            }}
          >
            <code>{selectedItem.linuxCode}</code>
          </Box>
        </Stack>

        <Box sx={{ mb: 2 }}>
          <svg ref={svgRef} style={{ width: '100%', height: 'auto', display: 'block' }} />
        </Box>
        <Box ref={hostRef} sx={{ width: '100%', height: 240 }} />
      </Paper>
    </Container>
  );
}
