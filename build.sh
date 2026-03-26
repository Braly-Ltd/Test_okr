#!/usr/bin/env bash
set -o errexit

# Build Frontend
cd frontend
npm install
npm run build
cd ..

# Copy frontend build to backend static dir
rm -rf backend/static
cp -r frontend/dist backend/static

# Install Backend dependencies
cd backend
pip install -r requirements.txt
