# Veggix Notes

A simple and elegant desktop notes application built with Electron, HTML, CSS and JavaScript.

## Features

- Create and manage notes
- Organize notes into categories
- Mark notes as favorites
- Move notes to trash
- Restore or permanently delete notes
- Create, rename and delete categories
- Clean and modern user interface
- Native Linux desktop application

## Installation

### Debian

Download the DEB package from GitHub Releases and install it:

    sudo apt install "./Veggix Notes-1.0.0-amd64.deb"

### AppImage

Install FUSE compatibility if necessary:

    sudo apt install libfuse2t64

Run the AppImage:

    chmod +x "Veggix Notes-1.0.0-x86_64.AppImage"
    ./"Veggix Notes-1.0.0-x86_64.AppImage"

## Development

Requirements: Node.js 22.12.0 or newer and npm.

    git clone https://github.com/srdjanbaic/VeggixNotes.git
    cd VeggixNotes
    npm install
    npm start

## Build

    npm run dist:linux

Packages are generated in the dist directory.

## Technologies

- Electron
- HTML5
- CSS3
- JavaScript
- electron-builder

## License

ISC License.
