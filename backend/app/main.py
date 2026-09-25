from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .api.packet_analysis import router as packet_router

app = FastAPI(
    title="Packet Hunter Packet Analysis API",
    description="Browser-based Wireshark packet parsing and analysis service for cybersecurity training.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(packet_router)

@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "packet-hunter-analyzer"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True)
