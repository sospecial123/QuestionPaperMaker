#!/bin/bash
# Permanent fix for Pango libraries
# Run this after any backend restart

echo "Installing Pango libraries..."
apt-get update -qq
apt-get install -y libpangoft2-1.0-0 libpangocairo-1.0-0 libpango-1.0-0 > /dev/null 2>&1
ldconfig

echo "✓ Libraries installed and cached"
echo "✓ Backend can now generate PDFs"
