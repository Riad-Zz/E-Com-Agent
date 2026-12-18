from dataclasses import dataclass
import re


@dataclass(frozen=True)
class SmallTalkMatch:
    """Matched conversational intent and friendly UNeed assistant response."""

    intent: str
    response: str


_GREETING_HI_PATTERN = re.compile(
    r"^(?:hi|hey|hiya|yo|hola|salam|assalamu\s+alaikum|alsalamu\s+alaykum)"
    r"(?:\s+(?:there|bot|assistant|uneed|friend))?$"
)
_GREETING_HELLO_PATTERN = re.compile(
    r"^(?:hello|good\s+morning|good\s+afternoon|good\s+evening)"
    r"(?:\s+(?:there|bot|assistant|uneed|friend))?$"
)
_STATUS_PATTERN = re.compile(
    r"^(?:(?:hi|hey|hello)[,\s]+)?"
    r"(?:how\s+are\s+(?:you|u)(?:\s+(?:doing|today))?|"
    r"how(?:'s|\s+is)\s+it\s+going|how\s+r\s+u|"
    r"what(?:'s|\s+is)\s+up|whats\s+up|sup)$"
)
_THANKS_PATTERN = re.compile(
    r"^(?:thanks(?:\s+(?:a\s+lot|so\s+much|very\s+much|again))?|"
    r"thank\s+(?:you|u)(?:\s+(?:so\s+much|very\s+much|a\s+lot))?|"
    r"thx|ty|much\s+appreciated|appreciate\s+it)$"
)
_GOODBYE_PATTERN = re.compile(
    r"^(?:bye|goodbye|good\s+bye|see\s+you(?:\s+(?:later|soon))?|"
    r"see\s+ya|cya|take\s+care|have\s+a\s+(?:good|nice|great)\s+day|"
    r"good\s+night|ttyl)$"
)
_IDENTITY_PATTERN = re.compile(
    r"^(?:who\s+are\s+you|what\s+are\s+you|what\s+can\s+you\s+do|"
    r"how\s+can\s+you\s+help|help(?:\s+me)?)$"
)
_ACK_PATTERN = re.compile(
    r"^(?:ok|okay|cool|nice|great|awesome|got\s+it|sounds\s+good|alright)$"
)


def _normalize_utterance(text: str) -> str:
    cleaned = text.strip().lower().replace("’", "'")
    cleaned = re.sub(r"[!?.,:;~]+", " ", cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


def match_conversational_intent(message: str) -> SmallTalkMatch | None:
    """Detect standalone greetings or small talk before running product tools."""
    normalized = _normalize_utterance(message)
    if not normalized:
        return None

    if _STATUS_PATTERN.match(normalized):
        return SmallTalkMatch(
            intent="small_talk_status",
            response="I'm doing great! Ready to help you find something.",
        )

    if _GREETING_HI_PATTERN.match(normalized):
        return SmallTalkMatch(
            intent="greeting",
            response="Hey! Welcome to UNeed. How can I help you today?",
        )

    if _GREETING_HELLO_PATTERN.match(normalized):
        return SmallTalkMatch(
            intent="greeting",
            response="Hello! Looking for something today?",
        )

    if _THANKS_PATTERN.match(normalized):
        return SmallTalkMatch(
            intent="thanks",
            response="You're welcome! Let me know if you need anything else.",
        )

    if _GOODBYE_PATTERN.match(normalized):
        return SmallTalkMatch(
            intent="goodbye",
            response="Goodbye! Feel free to ask anytime you need help shopping.",
        )

    if _IDENTITY_PATTERN.match(normalized):
        return SmallTalkMatch(
            intent="assistant_info",
            response=(
                "I'm your UNeed shopping assistant. Ask me for products, "
                "prices, categories, or current stock."
            ),
        )

    if _ACK_PATTERN.match(normalized):
        return SmallTalkMatch(
            intent="acknowledgment",
            response="Sounds good! Just tell me what you're looking for whenever you're ready.",
        )

    return None

