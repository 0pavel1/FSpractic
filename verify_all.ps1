echo "--- Running Backend Linters ---"
cd back
python -m ruff check .
python -m pyright .

echo "--- Running Backend Tests ---"
python -m pytest tests/

echo "--- Running Frontend Linters ---"
cd ../front
npm run lint

echo "--- Running Frontend Tests ---"
npm run test -- --run

cd ..
echo "--- ALL CHECKS PASSED ---"
