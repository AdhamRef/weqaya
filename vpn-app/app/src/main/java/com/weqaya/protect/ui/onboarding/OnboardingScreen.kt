package com.weqaya.protect.ui.onboarding

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.TrustCard
import com.weqaya.protect.ui.components.auroraBackground
import com.weqaya.protect.ui.theme.Ink500

/**
 * The first thing a fresh install shows: a plain question that sorts the two
 * kinds of people who open this app.
 *
 *  - Someone who already set up protection on the website just needs to log in.
 *  - Someone brand new needs the website's full journey — the questionnaire that
 *    builds their block-list and creates their NextDNS profile — which lives on
 *    the site and provisions server-side. We send them straight into it rather
 *    than rebuild it here (where it would drift and couldn't create profiles),
 *    then they come back and log in.
 *
 * The language is deliberately non-technical: no "NextDNS", no "profile", no
 * "DNS" — just "have you set this up before, or are you new?".
 */
@Composable
fun OnboardingScreen(
    onHaveAccount: () -> Unit,
    onNewUser: () -> Unit,
    viewModel: OnboardingViewModel = hiltViewModel(),
) {
    Column(
        Modifier
            .fillMaxSize()
            .auroraBackground()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 24.dp)
            .padding(top = 56.dp, bottom = 32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Image(
            painter = painterResource(R.drawable.weqaya_logo),
            contentDescription = stringResource(R.string.app_name),
            modifier = Modifier.height(84.dp),
        )

        Spacer(Modifier.height(20.dp))

        Text(
            text = stringResource(R.string.onboarding_title),
            style = MaterialTheme.typography.headlineMedium,
            color = MaterialTheme.colorScheme.primary,
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(8.dp))
        Text(
            text = stringResource(R.string.onboarding_subtitle),
            style = MaterialTheme.typography.bodyMedium,
            color = Ink500,
            textAlign = TextAlign.Center,
        )

        Spacer(Modifier.height(28.dp))

        Text(
            text = stringResource(R.string.onboarding_question),
            style = MaterialTheme.typography.titleMedium,
            color = MaterialTheme.colorScheme.onSurface,
            textAlign = TextAlign.Center,
        )

        Spacer(Modifier.height(20.dp))

        // Returning user — the primary, most-common action.
        GradientButton(
            text = stringResource(R.string.onboarding_have_account),
            onClick = {
                viewModel.markSeen()
                onHaveAccount()
            },
            leadingIcon = {
                Icon(
                    Icons.Filled.CheckCircle,
                    contentDescription = null,
                    tint = Color.White,
                    modifier = Modifier.size(20.dp),
                )
            },
        )

        Spacer(Modifier.height(14.dp))

        // New user — straight into the native questionnaire + sign-up.
        OutlinedButton(
            onClick = {
                viewModel.markSeen()
                onNewUser()
            },
            shape = RoundedCornerShape(18.dp),
            modifier = Modifier
                .fillMaxWidth()
                .height(60.dp),
        ) {
            Icon(
                Icons.AutoMirrored.Filled.OpenInNew,
                contentDescription = null,
                modifier = Modifier.size(20.dp),
            )
            Spacer(Modifier.size(10.dp))
            Text(
                stringResource(R.string.onboarding_new_user),
                style = MaterialTheme.typography.labelLarge,
            )
        }

        Spacer(Modifier.height(10.dp))
        Row(
            Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.Center,
        ) {
            Text(
                text = stringResource(R.string.onboarding_new_user_hint),
                style = MaterialTheme.typography.bodySmall,
                color = Ink500,
                textAlign = TextAlign.Center,
            )
        }

        Spacer(Modifier.height(28.dp))

        TrustCard()

        Spacer(Modifier.height(16.dp))
    }
}
