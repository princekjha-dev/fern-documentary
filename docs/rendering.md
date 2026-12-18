# Rendering & Hardware Optimization

Configured in `config/hardware-profile.json` for Ubuntu Linux with 7 GB RAM and integrated graphics (`Intel Core i3-1115G4` / `Intel UHD Graphics`):

| Profile | Flag | Resolution | FPS | Shadows / PostFX | Chunk Length |
| --- | --- | --- | --- | --- | --- |
| Draft | `--draft` | `960x540` | `15` | Off | `28 s` |
| Preview | `--preview` | `1280x720` | `20` | Shadows only | `24 s` |
| Production | `--production` | `1920x1080` | `25` | Shadows + Bloom + DOF | `18 s` |

## Interrupted Render Recovery

Every completed chunk is recorded in `<project>/chunks/checkpoint.json`. Pass `--resume` to skip completed chunks and resume from the failure point:

```bash
node src/engine/produce.mjs examples/the-server-that-shouldnt-exist --production --resume
```
