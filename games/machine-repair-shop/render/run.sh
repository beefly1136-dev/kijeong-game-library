#!/bin/bash
# 렌더링 환경: python3.13 + pip install bpy scikit-image pillow
export OUT=${OUT:-/tmp/render}; PY=${PY:-python3}
exec $PY "$@" 2>&1 | grep -E "Error|error|line |Saved|assert" 
