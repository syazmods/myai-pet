# 3D models (not included)
The app ships with a 2.5D animated pet (components/PetAvatar.tsx). To add real 3D:
- One .glb per species (bunny, cat, bear, dragon), under ~2 MB and ~15k triangles, textures up to 1024px.
- Animation clips: idle, eat, play, bathe, sleep, cuddle. Separate meshes or attach points for hat, face, neck.
- Render with a 3D library (e.g. expo-gl + three + @react-three/fiber; needs a development build and device testing),
  accept the same props as PetAvatar, and fall back to PetAvatar when loading fails.
