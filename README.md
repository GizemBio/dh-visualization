# DH Parameter Visualization

Interactive 3D visualization for learning Denavit-Hartenberg (DH) convention in robotics.

🔗 **Live Demo:** [https://gizembio.github.io/dh-visualization/](https://gizembio.github.io/dh-visualization/)

![DH Visualization Screenshot](screenshot.png)

## Features

- **Interactive 3D robot arm** with adjustable joint angles
- **Real-time DH parameter modification** - see how each parameter affects the arm
- **Coordinate frame visualization** - understand how frames change at each joint
- **Quick presets** for common arm configurations
- **Educational focus** - designed for learning robotics kinematics

## What You'll Learn

- How Denavit-Hartenberg parameters describe robot geometry
- The role of each parameter: θ (joint angle), d (offset), a (length), α (twist)
- How coordinate frames are attached to robot links
- Forward kinematics: computing end-effector position from joint angles

## The Robot

This visualization models a 3-DOF anthropomorphic arm:

| Joint | Description | Analogy |
|-------|-------------|---------|
| Joint 1 | Vertical rotation | Shoulder rotation (turn left/right) |
| Joint 2 | Horizontal rotation | Shoulder flexion (raise arm up/down) |
| Joint 3 | Horizontal rotation | Elbow flexion (bend elbow) |

## DH Parameters

| Joint | θ | d | a | α |
|-------|---|---|---|---|
| 1 | θ₁ (variable) | 0.5 | 0 | 90° |
| 2 | θ₂ (variable) | 0 | 1.0 | 0° |
| 3 | θ₃ (variable) | 0 | 0.8 | 0° |

## Local Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Deploy to GitHub Pages
npm run deploy
```

## Technologies

- React 18
- Vite
- Pure SVG for 3D visualization (no heavy 3D libraries)

## Author

**Gizem Özkaya**  
Biomechanist → Physical AI Researcher

- [LinkedIn](https://linkedin.com/in/gizem-ozkaya)
- [GitHub](https://github.com/GizemBio)

## Acknowledgments

Based on Stanford CS223A: Introduction to Robotics by Prof. Oussama Khatib.

## License

MIT License - feel free to use for educational purposes!
