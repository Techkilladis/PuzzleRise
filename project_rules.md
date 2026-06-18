# Project Core Rules: Neumorphic Task Alarm App
####Please use sdk-54 to install
## 1. Project Overview
A React Native/Expo app featuring a dark neumorphic design system where users must complete cognitive tasks (Math or Drag-and-Drop Puzzle) to dismiss a ringing alarm.

## 2. Tech Stack & Environment
* **Framework:** React Native Typescript with Expo (Managed Workflow).
* **Styling:** Use Native wind StyleSheet with precise shadow definitions for Neumorphism (Drop shadows + Inner shadows/Elevation). 
* **Gestures & Animations:** `react-native-gesture-handler` and `react-native-reanimated`.
* **Notifications:** `expo-notifications` for scheduling local alarms.
* **Audio:** `expo-av` for playing the alarm sound continuously.

## 3. Strict Coding Guidelines
* **Comments:** Do not write any comments in the code.
* **Error Handling:** Do not use try-catch blocks anywhere in the codebase.
* **Naming Conventions:** Use variable names that are exactly one word long. 

## 4. Design System: Dark Neumorphism
* **Base Background:** Deep dark gray (e.g., `#2E3239`).
* **Accent Color:** Bright Neon Red/Orange (e.g., `#FF4D4D`) for active states, the clock's second hand, and the main FAB.
* **Text Colors:** Light gray for primary text, darker muted gray for secondary text.
* **Neumorphic Shadows:** Soft rounded corners (border-radius: 15-20px). Top-left shadow must be light with low opacity. Bottom-right shadow must be dark with higher opacity. 

## 5. Screen Architecture & Flow

### Screen A: Home Dashboard
* **Top Half:** Large, neumorphic analog clock face. Recessed background, extruded hour markers, red second hand.
* **Bottom Half:** Scrollable list of scheduled alarms using neumorphic cards (Time, Repeating Days, Toggle Switch).
* **Overlay:** Glowing red neumorphic Floating Action Button (FAB) at the bottom center to add alarms.

### Screen B: Add/Edit Alarm
* Time picker and day selector.
* **Task Selector:** Dropdown/toggle to choose "Math" or "Puzzle".
* Save/Cancel buttons styled neumorphically.

### Screen C: The Ringing Screen (Active Alarm)
* Screen background pulses slowly. Alarm sound loops via `expo-av`.
* **Task 1 (Math):** Displays a random math equation with a custom neumorphic number pad. The alarm stops *only* when the correct answer is entered.
* **Task 2 (Puzzle):** Displays a 2x2 or 3x3 grid with scattered pieces below. The user must drag and drop pieces into the correct slots using gesture handler. The alarm stops *only* when the puzzle is complete.

## 6. Execution Protocol
Execute this project step-by-step. Do not generate the entire app at once. Await user confirmation before proceeding to the next step:
1. Environment Setup (Expo, dependencies).
2. Neumorphic Theme System (Utility components).
3. Home Screen & Clock.
4. Alarm Scheduling Logic (`expo-notifications`).
5. Math Task Implementation.
6. Puzzle Task Implementation (Drag-and-drop).