"""
VocaFlow AI - Telephony & Voice Gateway (Twilio / Webhook Provider)
Produces TwiML compliant responses, handles incoming call streams, speech gathering, and transfers.
"""
from typing import Dict, Any, Optional

class TelephonyGateway:
    def handle_incoming_call(self, from_number: str, to_number: str, business_id: str, greeting: str) -> str:
        """
        Generates Twilio TwiML XML to speak greeting and start speech gather.
        """
        xml_response = f"""<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="Polly.Joanna-Neural">{greeting}</Say>
    <Gather input="speech" action="/api/telephony/gather?biz={business_id}" timeout="4" speechTimeout="auto">
        <Say>How can I help you today?</Say>
    </Gather>
    <Say>We did not receive any input. Goodbye.</Say>
    <Hangup/>
</Response>"""
        return xml_response

    def handle_call_transfer(self, transfer_number: str, message: str = "Please hold while we transfer your call.") -> str:
        """
        Generates Twilio TwiML to transfer/dial staff phone number.
        """
        xml_response = f"""<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="Polly.Joanna-Neural">{message}</Say>
    <Dial timeout="25" record="record-from-answer">
        <Number>{transfer_number}</Number>
    </Dial>
</Response>"""
        return xml_response

telephony_gateway = TelephonyGateway()
