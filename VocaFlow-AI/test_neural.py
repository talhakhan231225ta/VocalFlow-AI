import asyncio
import uuid
import re
import datetime
import websockets

TRUSTED_CLIENT_TOKEN = "6A5AA1D4EAFF4E9FB37E23D68491D6F4"
WSS_URL = f"wss://speech.platform.bing.com/consumer/speech/synthesize/readahead/edge/v1?TrustedClientToken={TRUSTED_CLIENT_TOKEN}&ConnectionId={uuid.uuid4().hex}"

async def synthesize_neural(text: str, voice: str = "en-US-JennyNeural", rate_pct: int = 0, pitch_pct: int = 0) -> bytes:
    req_id = uuid.uuid4().hex
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%a %b %d %Y %H:%M:%S GMT+0000 (Coordinated Universal Time)")
    
    rate_str = f"{rate_pct:+d}%" if rate_pct != 0 else "+0%"
    pitch_str = f"{pitch_pct:+d}Hz" if pitch_pct != 0 else "+0Hz"

    # SSML payload
    ssml = (
        f"<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'>"
        f"<voice name='{voice}'>"
        f"<prosody pitch='{pitch_str}' rate='{rate_str}' volume='+0%'>"
        f"{text}"
        f"</prosody>"
        f"</voice>"
        f"</speak>"
    )

    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0",
        "Origin": "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold"
    }

    audio_chunks = bytearray()

    async with websockets.connect(WSS_URL, additional_headers=headers, max_size=None) as ws:
        # Config message
        config_msg = (
            f"X-Timestamp:{now}\r\n"
            "Content-Type:application/json; charset=utf-8\r\n"
            "Path:speech.config\r\n\r\n"
            '{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}\r\n'
        )
        await ws.send(config_msg)

        # SSML message
        ssml_msg = (
            f"X-RequestId:{req_id}\r\n"
            "Content-Type:application/ssml+xml\r\n"
            f"X-Timestamp:{now}Z\r\n"
            "Path:ssml\r\n\r\n"
            f"{ssml}"
        )
        await ws.send(ssml_msg)

        while True:
            msg = await ws.recv()
            if isinstance(msg, bytes):
                # Binary audio data: starts with 2-byte header length
                header_len = int.from_bytes(msg[:2], byteorder="big")
                header = msg[2:2 + header_len].decode("utf-8", errors="ignore")
                if "Path:audio" in header:
                    audio_data = msg[2 + header_len:]
                    audio_chunks.extend(audio_data)
            elif isinstance(msg, str):
                if "Path:turn.end" in msg:
                    break

    return bytes(audio_chunks)

def test():
    text = "Hello! This is a realistic, ultra human-like voice for your WhatsApp audio notes."
    audio = asyncio.run(synthesize_neural(text, voice="en-US-JennyNeural"))
    print("Generated Neural MP3 size:", len(audio), "bytes")
    with open("test_human_voice.mp3", "wb") as f:
        f.write(audio)
    print("Saved test_human_voice.mp3 successfully!")

if __name__ == "__main__":
    test()
