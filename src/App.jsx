import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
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

const AUDIT_PROJECTS = [
  {
    id: 'freefall',
    name: 'freefall',
    linuxFit: 68,
    height: 1.4,
    stack: 'Python + Swift (macOS 14+, Win/Linux preview)',
    captureGrounding: 'Changed-frame capture (ScreenCaptureKit on macOS); single-app scoping',
    decisionSafety: 'Dual-brain fast/streaming loop, Background mode, MCP server, Escx2 stop',
    voiceIo: 'BYO APIs (OpenAI, Anthropic, Gemini, OpenRouter) + Ollama / LM Studio',
    linuxSub: 'xdg-desktop-portal + PipeWire / XDamage capture; AT-SPI2 + ydotool/libei input'
  },
  {
    id: 'altitude',
    name: 'altitude',
    linuxFit: 55,
    height: 1.1,
    stack: 'Swift (macOS 14+ only)',
    captureGrounding: 'Screen Recording + Accessibility; overlay arrows and checklists',
    decisionSafety: 'Delegates to Claude Code CLI or Codex CLI, plus Ollama/LM Studio/MLX',
    voiceIo: 'On-device Whisper STT + optional Kokoro TTS',
    linuxSub: 'GTK4 Layer Shell overlay; Ollama qwen3-vl:4b / llama.cpp; whisper.cpp + Kokoro'
  },
  {
    id: 'localdive',
    name: 'localdive',
    linuxFit: 94,
    height: 2.2,
    stack: 'Python (Linux, macOS, Windows)',
    captureGrounding: 'OS accessibility tree first; Deixis visual grounding fallback',
    decisionSafety: 'Single-pass probability-scored decision model; 100% offline; MCP server',
    voiceIo: 'Moonshine STT + VoxCPM TTS with 150 ms barge-in and echo guard',
    linuxSub: 'Direct Linux core: AT-SPI2 tree + Deixis grounding + Moonshine/VoxCPM pipeline'
  },
  {
    id: 'opendive',
    name: 'opendive',
    linuxFit: 88,
    height: 1.9,
    stack: 'TypeScript + Electron (Linux GNOME Wayland primary)',
    captureGrounding: 'Changed screen frames streamed over live session; Linux AppImage x64',
    decisionSafety: 'Realtime streaming loop (Gemini Live, OpenAI Realtime, OpenRouter); cursor overlay',
    voiceIo: 'Live PCM audio stream; optional local whisper.cpp fallback',
    linuxSub: 'Wayland portal capture + whisper.cpp local STT + non-Electron input/overlay layer'
  },
  {
    id: 'openskydive',
    name: 'OpenSkydive',
    linuxFit: 50,
    height: 1.0,
    stack: 'Swift (macOS native)',
    captureGrounding: 'macOS screen capture + native UI inspection',
    decisionSafety: 'Practice mode (no permissions) and Review mode (Allow once gate)',
    voiceIo: 'Local-first; Apple Intelligence, MLX Qwen3 4B, Ollama qwen3-vl:4b, Dexter-1',
    linuxSub: 'Port Practice/Review gate state machine; swap MLX for Ollama / CUDA Dexter-1'
  }
];

const LINUX_LAYERS = [
  { id: 'capture', label: 'Portal / X11 Capture', weight: 82, height: 1.6, note: 'xdg-desktop-portal + PipeWire on Wayland; XDamage/SHM on X11.' },
  { id: 'grounding', label: 'AT-SPI2 + Deixis', weight: 90, height: 2.0, note: 'Accessibility tree queries first, Deixis visual point fallback.' },
  { id: 'safety', label: 'Practice & Escx2 Gate', weight: 95, height: 2.2, note: 'Confidence threshold, Allow-once prompt, and immediate halt key.' },
  { id: 'voice', label: 'Moonshine / whisper.cpp', weight: 86, height: 1.8, note: 'Local STT/TTS with barge-in and echo suppression without cloud lock-in.' }
];

export default function App() {
  const [viewMode, setViewMode] = useState('repos');
  const [threshold, setThreshold] = useState(50);
  const [selectedId, setSelectedId] = useState('localdive');

  const svgRef = useRef(null);
  const hostRef = useRef(null);
  const sceneRef = useRef(null);

  const activeList = viewMode === 'repos' ? AUDIT_PROJECTS : LINUX_LAYERS;
  const barCount = activeList.length;

  const selectedEntry = useMemo(
    () => activeList.find((item) => item.id === selectedId) || activeList[0],
    [activeList, selectedId]
  );

  useEffect(() => {
    if (!activeList.some((item) => item.id === selectedId) && activeList[0]) {
      setSelectedId(activeList[0].id);
    }
  }, [activeList, selectedId]);

  useEffect(() => {
    const svgNode = svgRef.current;
    if (!svgNode) return;

    const width = 580;
    const height = 210;
    const margin = { top: 18, right: 16, bottom: 32, left: 48 };

    const x = d3
      .scaleBand()
      .domain(activeList.map((d) => d.id))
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
      .data(activeList)
      .join('rect')
      .attr('x', (d) => x(d.id))
      .attr('y', (d) => y(viewMode === 'repos' ? d.linuxFit : d.weight))
      .attr('width', x.bandwidth())
      .attr('height', (d) => {
        const score = viewMode === 'repos' ? d.linuxFit : d.weight;
        return Math.max(0, height - margin.bottom - y(score));
      })
      .attr('rx', 4)
      .attr('fill', (d) => {
        const score = viewMode === 'repos' ? d.linuxFit : d.weight;
        if (d.id === selectedEntry.id) return '#ffb74d';
        return score >= threshold ? '#4fc3f7' : '#546e7a';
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
      .call(d3.axisBottom(x).tickFormat((id) => activeList.find((d) => d.id === id)?.name || activeList.find((d) => d.id === id)?.label || id));

    svg
      .append('g')
      .attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(5));
  }, [activeList, viewMode, threshold, selectedEntry]);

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
      const entry = activeList[idx];
      if (!entry) return;
      const score = viewMode === 'repos' ? entry.linuxFit : entry.weight;
      const h = Math.max(0.25, entry.height * (score / 60));
      mesh.scale.set(1, h, 1);
      mesh.position.y = h / 2;
      if (entry.id === selectedEntry.id) {
        mat.color.setHex(0xffb74d);
      } else if (score >= threshold) {
        mat.color.setHex(0x4fc3f7);
      } else {
        mat.color.setHex(0x546e7a);
      }
    });
  }, [activeList, viewMode, threshold, selectedEntry]);

  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      <Paper sx={{ p: 3 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2} sx={{ mb: 2 }}>
          <Typography variant="h6">Skydive Alternatives & Linux Component Audit</Typography>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={viewMode}
            onChange={(_, val) => {
              if (val) setViewMode(val);
            }}
          >
            <ToggleButton value="repos">5 Repos (Linux Fit)</ToggleButton>
            <ToggleButton value="linux">Linux Stack Layers</ToggleButton>
          </ToggleButtonGroup>
        </Stack>

        <Typography variant="body2" gutterBottom>
          Readiness Threshold: {threshold}%
        </Typography>
        <Slider
          min={20}
          max={95}
          step={5}
          value={threshold}
          onChange={(_, val) => setThreshold(Number(val))}
        />

        <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ my: 1.5 }}>
          {activeList.map((item) => {
            const title = viewMode === 'repos' ? item.name : item.label;
            const val = viewMode === 'repos' ? item.linuxFit : item.weight;
            return (
              <Chip
                key={item.id}
                label={`${title}: ${val}%`}
                color={item.id === selectedEntry.id ? 'warning' : 'default'}
                onClick={() => setSelectedId(item.id)}
              />
            );
          })}
        </Stack>

        {viewMode === 'repos' ? (
          <Stack spacing={0.5} sx={{ mb: 2 }}>
            <Typography variant="subtitle1">{selectedEntry.name} — {selectedEntry.stack}</Typography>
            <Typography variant="body2">Capture & Grounding: {selectedEntry.captureGrounding}</Typography>
            <Typography variant="body2">Decision & Safety: {selectedEntry.decisionSafety}</Typography>
            <Typography variant="body2">Voice I/O: {selectedEntry.voiceIo}</Typography>
            <Typography variant="body2" color="secondary.main">Linux Substitute: {selectedEntry.linuxSub}</Typography>
          </Stack>
        ) : (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {selectedEntry.label}: {selectedEntry.note}
          </Typography>
        )}

        <Box sx={{ mb: 2 }}>
          <svg ref={svgRef} style={{ width: '100%', height: 'auto', display: 'block' }} />
        </Box>
        <Box ref={hostRef} sx={{ width: '100%', height: 240 }} />
      </Paper>
    </Container>
  );
}
