package com.weqaya.protect.ui.onboarding

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.Mascot
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.SecondaryButton
import com.weqaya.protect.ui.components.TrustLines
import com.weqaya.protect.ui.components.starPattern
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Brand900
import com.weqaya.protect.ui.theme.Canvas
import com.weqaya.protect.ui.theme.Mint300
import com.weqaya.protect.ui.theme.Teal600

/**
 * The first thing a fresh install shows: what this is, that it's free, and one
 * obvious way to begin.
 *
 * "Start" leads because a fresh install is nearly always a new person; whoever
 * set protection up on the website has the second button.
 */
@Composable
fun OnboardingScreen(
    onHaveAccount: () -> Unit,
    onNewUser: () -> Unit,
    viewModel: OnboardingViewModel = hiltViewModel(),
) = OnboardingContent(
    onStart = {
        viewModel.markSeen()
        onNewUser()
    },
    onHaveAccount = {
        viewModel.markSeen()
        onHaveAccount()
    },
)

@Composable
fun OnboardingContent(onStart: () -> Unit, onHaveAccount: () -> Unit) {
    // A short phone gets a smaller face, so the promises below stay in sight.
    val height = LocalConfiguration.current.screenHeightDp
    val face = when {
        height < 640 -> 96.dp
        height < 840 -> 128.dp
        else -> 164.dp
    }
    Column(Modifier.fillMaxSize().background(Canvas)) {
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
            Column(
                Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(bottomStart = 40.dp, bottomEnd = 40.dp))
                    .background(Brush.verticalGradient(listOf(Brand900, Brand800, Teal600)))
                    .starPattern(Color.White.copy(alpha = 0.12f))
                    .statusBarsPadding()
                    .padding(top = 16.dp, bottom = 32.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text(stringResource(R.string.brand_wordmark), style = MaterialTheme.typography.headlineSmall, color = Color.White)
                Box(
                    Modifier.size(face * 1.36f).drawBehind {
                        drawCircle(Brush.radialGradient(listOf(Mint300.copy(alpha = 0.36f), Color.Transparent)))
                    },
                    contentAlignment = Alignment.Center,
                ) { Mascot(Mood.Wink, Modifier.height(face)) }
                Text(
                    stringResource(R.string.onboarding_title),
                    style = MaterialTheme.typography.displaySmall,
                    color = Color.White,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.padding(horizontal = 24.dp).semantics { heading() },
                )
                Spacer(Modifier.height(8.dp))
                Text(
                    stringResource(R.string.onboarding_subtitle),
                    style = MaterialTheme.typography.bodyLarge,
                    color = Color.White.copy(alpha = 0.9f),
                    textAlign = TextAlign.Center,
                    modifier = Modifier.padding(horizontal = 32.dp),
                )
            }
            TrustLines(Modifier.padding(horizontal = 28.dp, vertical = 26.dp), disclosureFirst = height < 640)
        }

        // Outside the scroll: on a short phone the way in is still on screen.
        Column(
            Modifier.fillMaxWidth().navigationBarsPadding().padding(horizontal = 24.dp).padding(bottom = 16.dp, top = 8.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            GradientButton(stringResource(R.string.onboarding_new_user), onStart)
            Spacer(Modifier.height(10.dp))
            SecondaryButton(stringResource(R.string.onboarding_have_account), onHaveAccount)
        }
    }
}
