import asyncio
import json
import urllib.error
import urllib.request
from typing import Iterable

from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.models.challenge import Challenge, ChallengeMembership
from app.models.user import User

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"
ANDROID_CHANNEL_ID = "training-reminders-v3"
CHALLENGE_CATEGORY_ID = "challenge-update"


def _is_expo_token(token: str | None) -> bool:
    if not token:
        return False
    return token.startswith("ExponentPushToken[") or token.startswith("ExpoPushToken[")


def _send_expo_messages_sync(messages: list[dict]) -> None:
    if not messages:
        return
    body = json.dumps(messages).encode("utf-8")
    req = urllib.request.Request(
        EXPO_PUSH_URL,
        data=body,
        headers={
            "Accept": "application/json",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=6):
            pass
    except (urllib.error.URLError, TimeoutError):
        pass


async def send_push_notifications(
    tokens: Iterable[str | None],
    title: str,
    body: str,
    data: dict | None = None,
    category_id: str | None = None,
) -> None:
    valid_tokens = list({t for t in tokens if _is_expo_token(t)})
    if not valid_tokens:
        return

    messages = []
    for token in valid_tokens:
        msg: dict = {
            "to": token,
            "sound": "default",
            "channelId": ANDROID_CHANNEL_ID,
            "title": title,
            "body": body,
            "data": data or {},
        }
        if category_id:
            msg["categoryId"] = category_id
        messages.append(msg)
    await asyncio.to_thread(_send_expo_messages_sync, messages)


async def notify_salon_joined(
    session: AsyncSession,
    challenge: Challenge,
    joining_user: User,
) -> None:
    if not challenge.creator_id or challenge.creator_id == joining_user.id:
        return

    res = await session.execute(select(User).where(User.id == challenge.creator_id))
    creator = res.scalar_one_or_none()
    if creator is None or not creator.expo_push_token:
        return

    name = joining_user.display_name or joining_user.email.split("@")[0]
    await send_push_notifications(
        tokens=[creator.expo_push_token],
        title=challenge.title,
        body=f"{name} a rejoint ton salon privé.",
        data={"route": "/(workout)/challenge", "challengeId": str(challenge.id)},
        category_id=CHALLENGE_CATEGORY_ID,
    )


async def notify_challenge_workout_completed(
    session: AsyncSession,
    user: User,
    workout_title: str,
) -> None:
    my_memberships = await session.execute(
        select(ChallengeMembership.challenge_id).where(ChallengeMembership.user_id == user.id)
    )
    challenge_ids = list(my_memberships.scalars().all())
    if not challenge_ids:
        return

    teammates_res = await session.execute(
        select(User.expo_push_token)
        .join(ChallengeMembership, ChallengeMembership.user_id == User.id)
        .where(
            ChallengeMembership.challenge_id.in_(challenge_ids),
            User.id != user.id,
            User.expo_push_token.is_not(None),
        )
    )
    tokens = list(teammates_res.scalars().all())
    if not tokens:
        return

    name = user.display_name or user.email.split("@")[0]
    await send_push_notifications(
        tokens=tokens,
        title="Ton Pote Musclé",
        body=f"{name} vient de terminer « {workout_title} ».",
        data={"route": "/(workout)/challenge"},
        category_id=CHALLENGE_CATEGORY_ID,
    )
