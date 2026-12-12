from datetime import date
import html
import re
from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from fastapi.responses import HTMLResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.core.security import get_current_user
from app.db.session import get_session
from app.models.challenge import Challenge
from app.models.user import User
from app.schemas.challenges import (
    ChallengeBoardRead,
    ChallengeJourneyRead,
    ChallengeRead,
    JoinByCodeRequest,
    PrivateChallengeCreateRequest,
)
from app.services import challenge_service

challenges_router = APIRouter(tags=["Défis & Salons privés"])


@challenges_router.get("/challenges", response_model=list[ChallengeRead])
async def list_challenges(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await challenge_service.list_challenges(session, current_user)


@challenges_router.get("/me/challenges", response_model=list[ChallengeRead])
async def list_my_challenges(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await challenge_service.list_my_challenges(session, current_user)


@challenges_router.post("/challenges/{identifier}/join", response_model=ChallengeRead)
async def join_challenge(
    identifier: str,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await challenge_service.join_challenge(session, current_user, identifier)


@challenges_router.delete(
    "/challenges/{identifier}/leave",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def leave_challenge(
    identifier: str,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    await challenge_service.leave_challenge(session, current_user, identifier)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@challenges_router.post(
    "/private-challenges",
    response_model=ChallengeRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_private_challenge(
    data: PrivateChallengeCreateRequest,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await challenge_service.create_private_challenge(session, current_user, data)


@challenges_router.post("/private-challenges/join", response_model=ChallengeRead)
async def join_private_by_code(
    data: JoinByCodeRequest,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await challenge_service.join_private_by_code(session, current_user, data.code)


@challenges_router.delete(
    "/private-challenges/{challenge_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_private_challenge(
    challenge_id: UUID,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    await challenge_service.delete_private_challenge(session, current_user, challenge_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@challenges_router.get("/challenges/{identifier}/board", response_model=ChallengeBoardRead)
async def read_challenge_board(
    identifier: str,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await challenge_service.get_challenge_board(session, current_user, identifier)


@challenges_router.get("/challenges/{identifier}/journey", response_model=ChallengeJourneyRead)
async def read_challenge_journey(
    identifier: str,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await challenge_service.get_challenge_journey(session, current_user, identifier)


@challenges_router.get("/join/{code}", response_class=HTMLResponse, include_in_schema=False)
async def redirect_join_invite(
    code: str,
    session: AsyncSession = Depends(get_session),
):
    clean = re.sub(r"[^A-Z0-9-]", "", code.strip().upper())
    normalized = clean if clean.startswith("TPM-") else f"TPM-{clean}"

    res = await session.execute(
        select(Challenge).where(
            Challenge.is_private == True,  # noqa: E712
            Challenge.invite_code == normalized,
        )
    )
    challenge = res.scalar_one_or_none()
    is_expired = challenge is not None and challenge.ends_on < date.today()
    if is_expired and challenge is not None:
        challenge.invite_code = None
        await session.flush()

    title = challenge.title if challenge else "Salon privé · Ton Pote Musclé"

    safe_code = html.escape(normalized)
    safe_title = html.escape(title)
    deep_link = f"tonpotemuscle://join/{safe_code}"
    android_intent = (
        f"intent://join/{safe_code}#Intent;scheme=tonpotemuscle;"
        "package=com.tonpotemuscle.app;end"
    )

    body_cta = (
        "<p>Ce défi privé est terminé. Le code d'invitation a expiré.</p>"
        if is_expired
        else f"""<p>Tu as été invité à rejoindre ce défi privé sur Ton Pote Musclé.</p>
    <div class="code">{safe_code}</div>
    <a class="btn" id="open-btn" href="{deep_link}">Ouvrir dans l'app</a>
  </div>
  <script>
    var isAndroid = /Android/i.test(navigator.userAgent);
    var target = isAndroid ? "{android_intent}" : "{deep_link}";
    document.getElementById("open-btn").setAttribute("href", target);
    window.location.replace(target);
  </script>"""
    )

    page = f"""<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{safe_title}</title>
  <style>
    body {{
      margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: #0D0D0E; color: #FAFAFA; min-height: 100vh;
      display: flex; align-items: center; justify-content: center; padding: 24px;
    }}
    .card {{
      width: 100%; max-width: 380px; background: #141416;
      border: 1px solid rgba(255,255,255,0.08); border-radius: 22px;
      padding: 28px 22px; text-align: center;
    }}
    h1 {{ font-size: 20px; margin: 0 0 8px; letter-spacing: -0.3px; }}
    p {{ font-size: 14px; color: #8E8E93; margin: 0 0 20px; line-height: 1.45; }}
    .code {{
      display: inline-block; background: #1C1C20; padding: 10px 18px;
      border-radius: 12px; font-weight: 800; font-size: 18px;
      letter-spacing: 2px; margin-bottom: 22px;
    }}
    .btn {{
      display: block; background: #E6F419; color: #111111; text-decoration: none;
      font-weight: 800; font-size: 15px; padding: 15px 20px; border-radius: 26px;
    }}
  </style>
</head>
<body>
  <div class="card">
    <h1>{safe_title}</h1>
    {body_cta}
  {"" if is_expired else ""}</body>
</html>"""
    return HTMLResponse(content=page)
